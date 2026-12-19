from fastapi import APIRouter, HTTPException

from app.models.schemas import ChatRequest
from app.services.gemini_service import chat

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("")
async def fashion_chat(payload: ChatRequest):
    try:
        answer = await chat(payload.message, payload.history, [item.model_dump() for item in payload.images])
        return {"message": answer}
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
