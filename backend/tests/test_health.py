import asyncio
import io
from PIL import Image
import pytest
from starlette.datastructures import Headers, UploadFile

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_endpoint(monkeypatch):
    async def comfyui_available():
        return {"server_available": True, "checkpoint_available": True}

    monkeypatch.setattr("app.main.check_comfyui", comfyui_available)
    response = client.get("/api/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["providers"]["gemini"]["live_check"] == "not_performed"
    assert payload["providers"]["image_generation"]["status"] == "connected"
    assert payload["providers"]["image_generation"]["live_check"] == "passed"
    assert payload["providers"]["image_generation"]["checkpoint_available"] is True


def test_health_reports_provider_configuration_without_exposing_keys(monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "gemini_api_key", "test-gemini-secret")
    async def comfyui_unavailable():
        return {"server_available": False, "checkpoint_available": None}

    monkeypatch.setattr("app.main.check_comfyui", comfyui_unavailable)
    response = client.get("/api/health")

    assert response.status_code == 200
    payload = response.json()
    assert payload["gemini_configured"] is True
    assert payload["providers"]["gemini"] == {
        "status": "configured",
        "model": settings.gemini_model,
        "live_check": "not_performed",
    }
    assert payload["image_generation_configured"] is False
    assert payload["providers"]["image_generation"]["status"] == "unavailable"
    assert payload["providers"]["image_generation"]["live_check"] == "failed"
    assert "test-gemini-secret" not in response.text


def test_health_reports_local_comfyui_configuration_without_credentials(monkeypatch):
    from app.core.config import settings

    async def comfyui_available():
        return {"server_available": True, "checkpoint_available": True}

    monkeypatch.setattr("app.main.check_comfyui", comfyui_available)
    monkeypatch.setattr(settings, "comfyui_url", "http://127.0.0.1:8188")
    monkeypatch.setattr(settings, "comfyui_checkpoint", "test-sd15.safetensors")
    response = client.get("/api/health")
    payload = response.json()

    assert response.status_code == 200
    assert payload["image_generation_configured"] is True
    assert payload["providers"]["image_generation"]["provider"] == "comfyui_local"
    assert payload["providers"]["image_generation"]["model"] == settings.comfyui_checkpoint
    assert payload["providers"]["image_generation"]["endpoint"] == settings.comfyui_url
    assert payload["providers"]["image_generation"]["server_available"] is True
    assert payload["providers"]["image_generation"]["checkpoint_available"] is True


def test_health_distinguishes_missing_checkpoint(monkeypatch):
    async def comfyui_without_checkpoint():
        return {"server_available": True, "checkpoint_available": False}

    monkeypatch.setattr("app.main.check_comfyui", comfyui_without_checkpoint)
    response = client.get("/api/health")
    payload = response.json()

    assert response.status_code == 200
    assert payload["image_generation_configured"] is False
    assert payload["providers"]["image_generation"]["status"] == "model_missing"
    assert payload["providers"]["image_generation"]["server_available"] is True
    assert payload["providers"]["image_generation"]["checkpoint_available"] is False
    assert "not installed" in payload["providers"]["image_generation"]["message"]


@pytest.mark.parametrize(
    ("installed_models", "expected"),
    [
        (["v1-5-pruned-emaonly.safetensors"], True),
        (["another-checkpoint.safetensors"], False),
    ],
)
def test_comfyui_live_check_verifies_checkpoint_listing(monkeypatch, installed_models, expected):
    observed_paths = []

    class FakeResponse:
        status_code = 200

        def __init__(self, payload):
            self.payload = payload

        def json(self):
            return self.payload

    class FakeAsyncClient:
        def __init__(self, **_kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_args):
            return None

        async def get(self, path):
            observed_paths.append(path)
            payload = {} if path == "/system_stats" else installed_models
            return FakeResponse(payload)

    from app.core.config import settings
    from app.services import image_service

    monkeypatch.setattr(settings, "comfyui_url", "http://127.0.0.1:8188")
    monkeypatch.setattr(settings, "comfyui_checkpoint", "v1-5-pruned-emaonly.safetensors")
    monkeypatch.setattr(image_service.httpx, "AsyncClient", FakeAsyncClient)

    result = asyncio.run(image_service.check_comfyui())

    assert result == {"server_available": True, "checkpoint_available": expected}
    assert observed_paths == ["/system_stats", "/models/checkpoints"]


def test_generate_endpoint_keeps_existing_response_shape(monkeypatch):
    async def fake_generate(prompt, count, source_images):
        assert prompt == "An editorial fashion portrait."
        assert count == 1
        assert source_images == []
        return [{"url": "/uploads/design.png"}]

    monkeypatch.setattr("app.routers.generation.generate_images", fake_generate)
    response = client.post(
        "/api/generate",
        json={"prompt": "An editorial fashion portrait.", "count": 1},
    )

    assert response.status_code == 200
    assert response.json() == {
        "provider_available": True,
        "images": [{"url": "/uploads/design.png"}],
    }


def test_generation_endpoint_without_provider_is_explicit(monkeypatch):
    async def comfyui_stopped(*_args):
        raise RuntimeError("ComfyUI is not running or is unreachable.")

    monkeypatch.setattr("app.services.image_service._run_workflow", comfyui_stopped)
    response = client.post("/api/generate", json={"prompt": "A red evening gown", "count": 1})
    assert response.status_code == 503
    assert "ComfyUI is not running" in response.json()["detail"]


def test_fabric_analysis_reports_missing_vision_provider(monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "gemini_api_key", "")
    response = client.post(
        "/api/fabric/analyze",
        files={"image": ("fabric.png", b"fabric-image-bytes", "image/png")},
    )
    assert response.status_code == 503
    assert "Gemini API key is not configured" in response.json()["detail"]


def test_fabric_analysis_surfaces_provider_rejection(monkeypatch):
    async def reject_key(_data_url):
        raise RuntimeError("Provider rejected configured credential.")

    monkeypatch.setattr("app.routers.analyze.analyze_fabric_image", reject_key)
    response = client.post(
        "/api/fabric/analyze",
        files={"image": ("fabric.png", b"fabric-image-bytes", "image/png")},
    )

    assert response.status_code == 503
    assert response.json()["detail"] == "Provider rejected configured credential."


def test_fabric_analysis_uses_uploaded_image_and_returns_structured_properties(monkeypatch):
    observed = {}

    async def fake_analyze(data_url):
        observed["data_url"] = data_url
        return {
            "fabric_type": "Cotton-like appearance",
            "primary_colour": "Pink",
            "secondary_colours": ["Green"],
            "pattern": "Floral print",
            "texture": "Matte woven surface",
            "characteristics": "The still image does not establish fibre composition.",
            "suitable_garments": ["Peplum top"],
            "styling_suitability": "Suitable for daywear.",
            "description": "Sentence one. Sentence two. Sentence three. Sentence four. Sentence five. Sentence six.",
            "palette": [{"name": "Pink", "hex": "#cc6688", "role": "primary"}],
            "confidence_note": "Fibre content cannot be confirmed visually.",
        }

    monkeypatch.setattr("app.routers.analyze.analyze_fabric_image", fake_analyze)
    response = client.post(
        "/api/fabric/analyze",
        files={"image": ("fabric.png", b"fabric-image-bytes", "image/png")},
    )
    assert response.status_code == 200
    assert response.json()["primary_colour"] == "Pink"
    assert observed["data_url"] == "data:image/png;base64,ZmFicmljLWltYWdlLWJ5dGVz"


def test_gemini_text_generation_request_and_response_are_handled_without_network(monkeypatch):
    observed = {}

    class FakeResponse:
        status_code = 200

        @staticmethod
        def json():
            return {"candidates": [{"content": {"parts": [{"text": "A refined summer look."}]}}]}

    class FakeClient:
        async def __aenter__(self):
            return self

        async def __aexit__(self, *_args):
            return None

        async def post(self, url, headers, json):
            observed["url"] = url
            observed["headers"] = headers
            observed["payload"] = json
            return FakeResponse()

    from app.core.config import settings
    from app.services import gemini_service

    monkeypatch.setattr(settings, "gemini_api_key", "test-gemini-secret")
    monkeypatch.setattr(gemini_service.httpx, "AsyncClient", lambda timeout: FakeClient())
    result = asyncio.run(gemini_service.analyze_images("Suggest a summer outfit.", []))

    assert result == {"provider_available": True, "text": "A refined summer look."}
    assert observed["url"].endswith(f"/models/{settings.gemini_model}:generateContent")
    assert observed["headers"] == {"x-goog-api-key": "test-gemini-secret"}
    assert "key=" not in observed["url"]
    assert "Suggest a summer outfit." in observed["payload"]["contents"][0]["parts"][0]["text"]


def test_chat_surfaces_provider_errors_without_internal_server_error(monkeypatch):
    async def reject_request(*_args):
        raise RuntimeError("Provider rejected configured credential.")

    monkeypatch.setattr("app.routers.chat.chat", reject_request)
    response = client.post(
        "/api/chat",
        json={"message": "Suggest an outfit.", "history": [], "images": []},
    )

    assert response.status_code == 502
    assert response.json()["detail"] == "Provider rejected configured credential."


def test_analyze_surfaces_provider_errors_without_internal_server_error(monkeypatch):
    async def reject_request(*_args):
        raise RuntimeError("Provider rejected configured credential.")

    monkeypatch.setattr("app.routers.analyze.analyze_images", reject_request)
    response = client.post(
        "/api/analyze",
        json={"feature": "stylist", "prompt": "Suggest an outfit.", "images": []},
    )

    assert response.status_code == 502
    assert response.json()["detail"] == "Provider rejected configured credential."


def test_gemini_fabric_vision_sends_uploaded_image_and_parses_properties(monkeypatch):
    import json

    observed = {}
    fabric_result = {
        "fabric_type": "Cotton-like appearance",
        "primary_colour": "Rose pink",
        "secondary_colours": ["Green"],
        "pattern": "Small floral print",
        "texture": "Matte woven surface",
        "characteristics": "The still image does not establish fibre composition.",
        "suitable_garments": ["Peplum top"],
        "styling_suitability": "Suitable for daytime wear.",
        "description": "First. Second. Third. Fourth. Fifth. Sixth.",
        "palette": [{"name": "Rose pink", "hex": "#cc6688", "role": "primary"}],
        "confidence_note": "Fibre content cannot be confirmed visually.",
    }

    async def fake_analyze(prompt, images, response_mime_type=None):
        observed["prompt"] = prompt
        observed["images"] = images
        observed["response_mime_type"] = response_mime_type
        return {"text": json.dumps(fabric_result)}

    from app.services import gemini_service

    monkeypatch.setattr(gemini_service, "analyze_images", fake_analyze)
    image_data = "data:image/jpeg;base64,ZmFicmljLXBob3Rv"
    result = asyncio.run(gemini_service.analyze_fabric_image(image_data))

    assert result == fabric_result
    assert observed["images"] == [{"data_url": image_data}]
    assert observed["response_mime_type"] == "application/json"
    assert "actual image as the sole source" in observed["prompt"]
    assert all(field in result for field in ("primary_colour", "texture", "pattern", "description"))


def test_fabric_generation_passes_uploaded_reference_to_image_editor(monkeypatch):
    observed = {}

    async def fake_edit(image, prompt, count):
        observed["image_bytes"] = await image.read()
        observed["prompt"] = prompt
        observed["count"] = count
        return [{"url": "/uploads/design.png"}]

    monkeypatch.setattr("app.routers.analyze.edit_from_fabric", fake_edit)
    response = client.post(
        "/api/fabric/generate",
        data={
            "garment_type": "floral cotton peplum top",
            "variation": "Square neckline and short sleeves",
            "fabric_description": "Pink floral pattern with green leaves.",
        },
        files={"image": ("fabric.png", b"original-fabric-bytes", "image/png")},
    )
    assert response.status_code == 200
    assert response.json()["images"] == [{"url": "/uploads/design.png"}]
    assert observed["image_bytes"] == b"original-fabric-bytes"
    assert "preserve its visible print" in observed["prompt"]
    assert "Pink floral pattern" in observed["prompt"]
    assert observed["count"] == 1


def test_fabric_generation_reports_unavailable_comfyui(monkeypatch):
    async def comfyui_stopped(*_args):
        raise RuntimeError("ComfyUI is not running or is unreachable.")

    monkeypatch.setattr("app.services.image_service._run_workflow", comfyui_stopped)
    response = client.post(
        "/api/fabric/generate",
        data={"garment_type": "peplum top"},
        files={"image": ("fabric.png", _png_bytes(Image.new("RGB", (16, 16))), "image/png")},
    )

    assert response.status_code == 502
    assert "ComfyUI is not running" in response.json()["detail"]


def _mock_comfyui_client(monkeypatch, observed, generated_bytes):
    class FakeResponse:
        def __init__(self, payload=None, content=b"", status_code=200):
            self.status_code = status_code
            self._payload = payload
            self.content = content

        def json(self):
            return self._payload

    class FakeAsyncClient:
        def __init__(self, **_kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_args):
            return None

        async def post(self, path, json=None, files=None, data=None):
            if path == "/upload/image":
                observed["uploaded_reference"] = files["image"][1]
                observed["upload_data"] = data
                return FakeResponse({"name": files["image"][0], "subfolder": ""})
            observed["workflow"] = json["prompt"]
            return FakeResponse({"prompt_id": "test-prompt-id"})

        async def get(self, path, params=None):
            if path == "/system_stats":
                return FakeResponse({})
            if path.startswith("/history/"):
                return FakeResponse(
                    {
                        "test-prompt-id": {
                            "status": {"status_str": "success"},
                            "outputs": {
                                "7": {
                                    "images": [
                                        {
                                            "filename": "stylegen_00001.png",
                                            "subfolder": "",
                                            "type": "output",
                                        }
                                    ]
                                }
                            },
                        }
                    }
                )
            observed["view_params"] = params
            return FakeResponse(content=generated_bytes)

    from app.services import image_service

    monkeypatch.setattr(image_service.httpx, "AsyncClient", FakeAsyncClient)


def _png_bytes(image):
    output = io.BytesIO()
    image.save(output, format="PNG")
    return output.getvalue()


def test_comfyui_text_to_image_returns_saved_generated_image(monkeypatch, tmp_path):
    observed = {}
    generated_bytes = _png_bytes(Image.new("RGB", (512, 512), color=(200, 80, 120)))
    _mock_comfyui_client(monkeypatch, observed, generated_bytes)
    from app.services import image_service

    monkeypatch.setattr(image_service, "uploads_directory", lambda: tmp_path)
    result = asyncio.run(image_service.generate_images(
        "An editorial rose evening gown.",
        count=1,
    ))
    assert len(result) == 1
    workflow = observed["workflow"]
    assert workflow["1"]["inputs"]["ckpt_name"] == "v1-5-pruned-emaonly.safetensors"
    assert workflow["2"]["inputs"]["text"] == "An editorial rose evening gown."
    assert workflow["4"]["class_type"] == "EmptyLatentImage"
    assert workflow["4"]["inputs"] == {"width": 512, "height": 512, "batch_size": 1}
    assert workflow["5"]["inputs"]["steps"] == 20
    assert workflow["5"]["inputs"]["latent_image"] == ["4", 0]
    assert observed["view_params"]["filename"] == "stylegen_00001.png"
    saved = tmp_path / result[0]["url"].rsplit("/", 1)[-1]
    with Image.open(saved) as output:
        assert output.size == (512, 512)
        assert output.format == "PNG"


def test_fabric_upload_rejects_non_image_file():
    response = client.post(
        "/api/fabric/analyze",
        files={"image": ("notes.txt", b"not an image", "text/plain")},
    )
    assert response.status_code == 415


def test_react_history_routes_return_spa_shell():
    assert client.get("/fabric-designer").status_code == 200
    assert client.get("/ai-stylist").status_code == 200
    assert client.get("/accessory-matcher").status_code == 200
    assert client.get("/virtual-tryon").status_code == 200
    assert client.get("/my-designs").status_code == 200


def test_comfyui_image_to_image_uploads_and_conditions_on_reference(monkeypatch, tmp_path):
    observed = {}
    generated_bytes = _png_bytes(Image.new("RGB", (512, 512), color=(100, 140, 90)))
    _mock_comfyui_client(monkeypatch, observed, generated_bytes)
    from app.services import image_service

    monkeypatch.setattr(image_service, "uploads_directory", lambda: tmp_path)
    input_image = io.BytesIO()
    Image.new("RGB", (300, 180), color=(220, 180, 190)).save(input_image, format="PNG")
    upload = UploadFile(
        filename="floral-fabric.png",
        file=io.BytesIO(input_image.getvalue()),
        headers=Headers({"content-type": "image/png"}),
    )
    result = asyncio.run(image_service.edit_from_fabric(upload, "Peplum top, preserve floral fabric", count=1))
    assert len(result) == 1
    workflow = observed["workflow"]
    assert observed["uploaded_reference"]
    assert observed["upload_data"] == {"overwrite": "true"}
    assert workflow["4"]["class_type"] == "LoadImage"
    assert workflow["5"]["class_type"] == "ImageScale"
    assert workflow["5"]["inputs"]["width"] == 512
    assert workflow["5"]["inputs"]["height"] == 512
    assert workflow["6"]["class_type"] == "VAEEncode"
    assert workflow["7"]["inputs"]["latent_image"] == ["6", 0]
    assert workflow["2"]["inputs"]["text"] == "Peplum top, preserve floral fabric"
    saved = tmp_path / result[0]["url"].rsplit("/", 1)[-1]
    with Image.open(saved) as output:
        assert output.size == (512, 512)
        assert output.format == "PNG"


def test_generate_endpoint_rejects_multiple_images_per_request():
    response = client.post(
        "/api/generate",
        json={"prompt": "A red evening gown", "count": 2},
    )
    assert response.status_code == 422


def test_comfyui_refuses_non_loopback_server_urls(monkeypatch):
    from app.core.config import settings
    from app.services.image_service import _run_workflow

    monkeypatch.setattr(settings, "comfyui_url", "http://example.com:8188")
    with pytest.raises(RuntimeError, match="loopback HTTP address"):
        asyncio.run(_run_workflow("A fashion editorial image"))
