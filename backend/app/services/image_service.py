import asyncio
import base64
import binascii
import io
import re
import secrets
import time
import uuid
from pathlib import Path
from typing import List
from urllib.parse import urlparse

import httpx
from fastapi import UploadFile
from PIL import Image, UnidentifiedImageError
from starlette.concurrency import run_in_threadpool

from app.core.config import settings


def uploads_directory() -> Path:
    configured = Path(settings.uploads_dir)
    if configured.is_absolute():
        return configured
    return Path(__file__).resolve().parents[2] / configured


def _comfyui_base_url() -> str:
    parsed = urlparse(settings.comfyui_url)
    if (
        parsed.scheme != "http"
        or parsed.hostname not in {"127.0.0.1", "::1"}
        or parsed.username
        or parsed.password
        or parsed.path not in {"", "/"}
        or parsed.query
        or parsed.fragment
    ):
        raise RuntimeError("ComfyUI must use a loopback HTTP address such as http://127.0.0.1:8188.")
    return settings.comfyui_url.rstrip("/")


async def check_comfyui() -> dict[str, bool | None]:
    try:
        base_url = _comfyui_base_url()
        timeout = httpx.Timeout(5.0, connect=2.0)
        async with httpx.AsyncClient(base_url=base_url, timeout=timeout) as client:
            server_response = await client.get("/system_stats")
            if server_response.status_code != 200:
                return {"server_available": False, "checkpoint_available": None}

            model_response = await client.get("/models/checkpoints")
            if model_response.status_code != 200:
                return {"server_available": True, "checkpoint_available": None}
            models = model_response.json()
            if not isinstance(models, list):
                return {"server_available": True, "checkpoint_available": None}

            installed = {
                str(model).replace("\\", "/").strip("/").casefold()
                for model in models
            }
            checkpoint = settings.comfyui_checkpoint.replace("\\", "/").strip("/").casefold()
            return {
                "server_available": True,
                "checkpoint_available": checkpoint in installed,
            }
    except (httpx.HTTPError, RuntimeError, ValueError):
        return {"server_available": False, "checkpoint_available": None}


def _decode_image(image_bytes: bytes) -> Image.Image:
    if not image_bytes:
        raise RuntimeError("The uploaded reference image is empty.")
    if len(image_bytes) > 10 * 1024 * 1024:
        raise RuntimeError("Each reference image must be 10 MB or smaller.")
    try:
        with Image.open(io.BytesIO(image_bytes)) as image:
            image.load()
            if image.format not in {"JPEG", "PNG", "WEBP"}:
                raise RuntimeError("Reference images must be JPEG, PNG, or WEBP.")
            return image.convert("RGB")
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError) as exc:
        raise RuntimeError("The reference image is not a valid JPEG, PNG, or WEBP image.") from exc


def _decode_data_url(data_url: str) -> Image.Image:
    match = re.fullmatch(r"data:image/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)", data_url)
    if not match:
        raise RuntimeError("Reference images must be JPEG, PNG, or WEBP data URLs.")
    try:
        image_bytes = base64.b64decode(match.group(1), validate=True)
    except (binascii.Error, ValueError) as exc:
        raise RuntimeError("The reference image data is not valid base64.") from exc
    return _decode_image(image_bytes)


def _save_image(image: Image.Image) -> dict:
    output_dir = uploads_directory()
    output_dir.mkdir(parents=True, exist_ok=True)
    file_name = f"{uuid.uuid4().hex}.png"
    output = io.BytesIO()
    image.save(output, format="PNG")
    (output_dir / file_name).write_bytes(output.getvalue())
    return {"url": f"/uploads/{file_name}"}


def _build_workflow(prompt: str, checkpoint: str, reference_name: str | None) -> dict:
    workflow = {
        "1": {
            "class_type": "CheckpointLoaderSimple",
            "inputs": {"ckpt_name": checkpoint},
        },
        "2": {
            "class_type": "CLIPTextEncode",
            "inputs": {"text": prompt, "clip": ["1", 1]},
        },
        "3": {
            "class_type": "CLIPTextEncode",
            "inputs": {
                "text": "low quality, blurry, deformed garment, extra limbs, text, watermark, collage",
                "clip": ["1", 1],
            },
        },
    }

    if reference_name:
        workflow.update(
            {
                "4": {
                    "class_type": "LoadImage",
                    "inputs": {"image": reference_name},
                },
                "5": {
                    "class_type": "ImageScale",
                    "inputs": {
                        "upscale_method": "lanczos",
                        "width": 512,
                        "height": 512,
                        "crop": "center",
                        "image": ["4", 0],
                    },
                },
                "6": {
                    "class_type": "VAEEncode",
                    "inputs": {"pixels": ["5", 0], "vae": ["1", 2]},
                },
                "7": {
                    "class_type": "KSampler",
                    "inputs": {
                        "seed": secrets.randbelow(2**32),
                        "steps": 20,
                        "cfg": 7,
                        "sampler_name": "euler",
                        "scheduler": "normal",
                        "denoise": 0.65,
                        "model": ["1", 0],
                        "positive": ["2", 0],
                        "negative": ["3", 0],
                        "latent_image": ["6", 0],
                    },
                },
                "8": {
                    "class_type": "VAEDecode",
                    "inputs": {"samples": ["7", 0], "vae": ["1", 2]},
                },
                "9": {
                    "class_type": "SaveImage",
                    "inputs": {"filename_prefix": "stylegen", "images": ["8", 0]},
                },
            }
        )
    else:
        workflow.update(
            {
                "4": {
                    "class_type": "EmptyLatentImage",
                    "inputs": {"width": 512, "height": 512, "batch_size": 1},
                },
                "5": {
                    "class_type": "KSampler",
                    "inputs": {
                        "seed": secrets.randbelow(2**32),
                        "steps": 20,
                        "cfg": 7,
                        "sampler_name": "euler",
                        "scheduler": "normal",
                        "denoise": 1,
                        "model": ["1", 0],
                        "positive": ["2", 0],
                        "negative": ["3", 0],
                        "latent_image": ["4", 0],
                    },
                },
                "6": {
                    "class_type": "VAEDecode",
                    "inputs": {"samples": ["5", 0], "vae": ["1", 2]},
                },
                "7": {
                    "class_type": "SaveImage",
                    "inputs": {"filename_prefix": "stylegen", "images": ["6", 0]},
                },
            }
        )
    return workflow


async def _upload_reference(client: httpx.AsyncClient, image: Image.Image) -> str:
    png = io.BytesIO()
    image.save(png, format="PNG")
    file_name = f"stylegen_reference_{uuid.uuid4().hex}.png"
    response = await client.post(
        "/upload/image",
        data={"overwrite": "true"},
        files={"image": (file_name, png.getvalue(), "image/png")},
    )
    if response.status_code >= 400:
        raise RuntimeError("ComfyUI could not accept the uploaded reference image.")
    try:
        result = response.json()
        uploaded_name = result["name"]
        subfolder = result.get("subfolder", "")
    except (ValueError, KeyError, TypeError) as exc:
        raise RuntimeError("ComfyUI returned an invalid reference-image upload response.") from exc
    return f"{subfolder}/{uploaded_name}" if subfolder else uploaded_name


async def _run_workflow(
    prompt: str,
    reference: Image.Image | None = None,
) -> Image.Image:
    try:
        base_url = _comfyui_base_url()
    except RuntimeError:
        raise

    timeout = httpx.Timeout(30.0, connect=5.0)
    try:
        async with httpx.AsyncClient(base_url=base_url, timeout=timeout) as client:
            reference_name = await _upload_reference(client, reference) if reference else None
            response = await client.post(
                "/prompt",
                json={"prompt": _build_workflow(prompt, settings.comfyui_checkpoint, reference_name)},
            )
            if response.status_code >= 400:
                if response.status_code == 404:
                    raise RuntimeError("ComfyUI API was not found. Start ComfyUI and confirm its local address.")
                raise RuntimeError(f"ComfyUI rejected the generation workflow (HTTP {response.status_code}).")
            try:
                prompt_result = response.json()
                prompt_id = prompt_result.get("prompt_id")
            except (ValueError, AttributeError) as exc:
                raise RuntimeError("ComfyUI returned an invalid workflow response.") from exc
            if not prompt_id:
                node_errors = prompt_result.get("node_errors", {})
                if node_errors:
                    raise RuntimeError(
                        "ComfyUI could not validate the workflow. Confirm the configured SD 1.5 checkpoint "
                        "is installed in models/checkpoints and its filename matches COMFYUI_CHECKPOINT."
                    )
                raise RuntimeError("ComfyUI did not queue the image-generation workflow.")

            deadline = time.monotonic() + settings.comfyui_timeout_seconds
            while time.monotonic() < deadline:
                history_response = await client.get(f"/history/{prompt_id}")
                if history_response.status_code >= 400:
                    raise RuntimeError("ComfyUI could not return generation status.")
                try:
                    history = history_response.json().get(prompt_id, {})
                except (ValueError, AttributeError) as exc:
                    raise RuntimeError("ComfyUI returned invalid generation status.") from exc
                if history:
                    status = history.get("status", {})
                    if status.get("status_str") == "error":
                        raise RuntimeError("ComfyUI failed while generating the image. Check its console for model errors.")
                    for node in history.get("outputs", {}).values():
                        for item in node.get("images", []):
                            if not isinstance(item, dict) or not item.get("filename"):
                                continue
                            image_response = await client.get(
                                "/view",
                                params={
                                    "filename": item["filename"],
                                    "subfolder": item.get("subfolder", ""),
                                    "type": item.get("type", "output"),
                                },
                            )
                            if image_response.status_code >= 400:
                                raise RuntimeError("ComfyUI generated an image but could not return its file.")
                            try:
                                return _decode_image(image_response.content)
                            except RuntimeError as exc:
                                raise RuntimeError("ComfyUI returned an invalid generated image.") from exc
                await asyncio.sleep(settings.comfyui_poll_interval_seconds)
    except httpx.ConnectError as exc:
        raise RuntimeError(
            "ComfyUI is not running or is unreachable. Start it locally, then retry image generation."
        ) from exc
    except httpx.TimeoutException as exc:
        raise RuntimeError("ComfyUI image generation timed out. Try again after checking its console.") from exc
    except httpx.RequestError as exc:
        raise RuntimeError("Could not communicate with the local ComfyUI server.") from exc

    raise RuntimeError("ComfyUI did not finish image generation before the configured timeout.")


async def generate_images(
    prompt: str,
    count: int = 1,
    source_images: list[dict] | None = None,
) -> List[dict]:
    if not prompt.strip():
        raise RuntimeError("Enter a fashion prompt before generating an image.")
    if count != 1:
        raise RuntimeError("ComfyUI is configured to generate one image per request.")
    if source_images and len(source_images) > 1:
        raise RuntimeError("Upload only one reference image per request.")
    reference = _decode_data_url(source_images[0].get("data_url") or "") if source_images else None
    generated = await _run_workflow(prompt, reference)
    return [await run_in_threadpool(_save_image, generated)]


async def edit_from_fabric(
    fabric: UploadFile,
    prompt: str,
    count: int = 1,
) -> List[dict]:
    if not prompt.strip():
        raise RuntimeError("A design prompt is required to generate a fabric-based image.")
    if count != 1:
        raise RuntimeError("ComfyUI is configured to generate one image per request.")
    image_bytes = await fabric.read()
    reference = _decode_image(image_bytes)
    generated = await _run_workflow(prompt, reference)
    return [await run_in_threadpool(_save_image, generated)]
