import base64
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from pydantic import ValidationError

from app.models.schemas import AnalyzeRequest, FabricAnalysis
from app.services.gemini_service import analyze_fabric_image, analyze_images
from app.services.image_service import edit_from_fabric

router = APIRouter(prefix="/api/analyze", tags=["analysis"])
fabric_router = APIRouter(prefix="/api/fabric", tags=["fabric design"])


async def read_fabric_upload(image: UploadFile) -> str:
    allowed_types = {"image/jpeg", "image/png", "image/webp"}
    if image.content_type not in allowed_types:
        raise HTTPException(status_code=415, detail="Upload a JPEG, PNG, or WEBP fabric image.")
    content = await image.read()
    if not content:
        raise HTTPException(status_code=400, detail="The uploaded image is empty.")
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Fabric images must be 10 MB or smaller.")
    await image.seek(0)
    return f"data:{image.content_type};base64,{base64.b64encode(content).decode('ascii')}"


@fabric_router.post("/analyze", response_model=FabricAnalysis)
async def analyze_fabric(image: UploadFile = File(...)):
    data_url = await read_fabric_upload(image)
    try:
        result = await analyze_fabric_image(data_url)
        return FabricAnalysis.model_validate(result)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ValidationError as exc:
        raise HTTPException(status_code=502, detail="Vision model returned incomplete fabric properties.") from exc


@fabric_router.post("/generate")
async def generate_fabric_designs(
    image: UploadFile = File(...),
    garment_type: str = Form("dress"),
    design_kind: str = Form("garment"),
    variation: str = Form("Design variation"),
    fabric_description: str = Form(""),
):
    await read_fabric_upload(image)
    if design_kind not in {"garment", "accessory", "look"}:
        raise HTTPException(status_code=422, detail="design_kind must be garment, accessory, or look.")
    if design_kind == "accessory":
        prompt = f"""Create a photorealistic editorial still-life product photograph of {garment_type}.
Use the uploaded fabric photograph only as the colour and pattern reference. The accessory must
coordinate with its visible colours and motifs, but must not be made out of the fabric unless
the described design specifically calls for it. Image-observed textile description: {fabric_description[:1200]}.
Styling direction: {variation[:300]}. Show one accessory clearly on a warm ivory studio surface,
soft editorial lighting, refined composition. No text, logo, collage, or unrelated clothing."""
    elif design_kind == "look":
        prompt = f"""Create a photorealistic full-length editorial fashion photograph of a complete styled look.
The model is wearing {garment_type}. Use the uploaded fabric photograph as the literal textile reference:
preserve its visible print, motif scale, arrangement, and colour palette as closely as possible.
Do not substitute another fabric or change the garment type. Image-observed textile description:
{fabric_description[:1200]}. Styling direction: {variation[:300]}. Coordinate jewellery, footwear,
and a handbag with the actual visible fabric colours. Warm ivory studio background, soft editorial light.
Do not add text, logos, collages, or unrelated garments."""
    else:
        prompt = f"""Create a photorealistic fashion product photograph of one {garment_type}.
Use the uploaded fabric photograph as the literal textile reference: preserve its visible print,
motif scale, arrangement, and colour palette as closely as possible. Do not substitute another
fabric, invent contrasting prints, or change the garment type. Tailor the garment using this
image-observed fabric description: {fabric_description[:1200]}.
Design variation: {variation[:300]}. Show one complete garment on a neutral studio mannequin,
clean warm ivory background, accurate construction, editorial soft lighting. Do not add text,
logos, collages, extra outfits, or accessories. The textile must remain visibly recognisable
as the uploaded reference fabric."""
    try:
        images = await edit_from_fabric(image, prompt, count=1)
        return {"images": images}
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.post("")
async def analyze(payload: AnalyzeRequest):
    feature_instructions = {
        "fabric": "Analyze fabric and create 3-4 garment variations with neckline, sleeves, length, silhouette, stitching details, and fabric-preservation notes.",
        "stylist": "Analyze the outfit and provide three complete styling combinations: minimal elegant, traditional classy, and modern trendy.",
        "matcher": "Compare every uploaded item for color, pattern, material, style compatibility, and return a match score plus alternatives.",
        "tryon": "Preserve the person's identity and body proportions and describe realistic virtual try-on outfits.",
        "chat": "Act as a fashion-only conversational assistant and answer the user's request.",
    }
    prompt = f"""Return a JSON object for a fashion user interface.
Feature: {payload.feature}
Request: {payload.prompt}
User preferences: body_type={payload.body_type or 'unspecified'}, season={payload.season or 'unspecified'}, occasion={payload.occasion or 'unspecified'}, style_vibe={payload.style_vibe or 'unspecified'}.
Instruction: {feature_instructions[payload.feature]}
Include short text fields and imagePrompt fields that describe only genuinely fashion-appropriate real photography prompts.
"""
    try:
        return await analyze_images(prompt, [item.model_dump() for item in payload.images])
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
