from fastapi import APIRouter, HTTPException

from app.models.schemas import GenerateRequest
from app.services.image_service import generate_images

router = APIRouter(prefix="/api/generate", tags=["generation"])


@router.post("")
async def generate(payload: GenerateRequest):
    try:
        images = await generate_images(payload.prompt, payload.count, [image.model_dump() for image in payload.source_images])
        return {"provider_available": True, "images": images}
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
