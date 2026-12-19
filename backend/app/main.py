from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.routers import analyze, chat, generation
from app.routers.analyze import fabric_router
from app.services.image_service import check_comfyui

app = FastAPI(title=settings.app_name, version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.cors_origins.split(",")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analyze.router)
app.include_router(fabric_router)
app.include_router(generation.router)
app.include_router(chat.router)

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DIST_DIR = PROJECT_ROOT / "dist"
IMAGES_DIR = PROJECT_ROOT / "images"
if DIST_DIR.exists():
    assets_dir = DIST_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")
if IMAGES_DIR.exists():
    app.mount("/images", StaticFiles(directory=IMAGES_DIR), name="images")

uploads_path = Path(settings.uploads_dir)
if not uploads_path.is_absolute():
    uploads_path = Path(__file__).resolve().parents[1] / uploads_path
uploads_path.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads_path), name="uploads")


@app.get("/api/health")
async def health():
    gemini_configured = bool(settings.gemini_api_key)
    comfyui = await check_comfyui()
    server_available = comfyui["server_available"]
    checkpoint_available = comfyui["checkpoint_available"]
    generation_ready = server_available and checkpoint_available is True
    if not server_available:
        image_status = "unavailable"
        image_message = "ComfyUI is not running or is unreachable."
    elif checkpoint_available is False:
        image_status = "model_missing"
        image_message = (
            "The configured checkpoint is not installed in ComfyUI: "
            f"{settings.comfyui_checkpoint}"
        )
    elif checkpoint_available is None:
        image_status = "model_check_unavailable"
        image_message = "ComfyUI is running, but the checkpoint list could not be verified."
    else:
        image_status = "connected"
        image_message = None
    return {
        "status": "ok",
        "gemini_configured": gemini_configured,
        "image_generation_configured": generation_ready,
        "providers": {
            "gemini": {
                "status": "configured" if gemini_configured else "not_configured",
                "model": settings.gemini_model,
                "live_check": "not_performed",
            },
            "image_generation": {
                "status": image_status,
                "provider": "comfyui_local",
                "model": settings.comfyui_checkpoint,
                "endpoint": settings.comfyui_url,
                "server_available": server_available,
                "checkpoint_available": checkpoint_available,
                "live_check": "passed" if generation_ready else "failed",
                "message": image_message,
            },
        },
    }


@app.get("/")
def index():
    index_path = DIST_DIR / "index.html" if (DIST_DIR / "index.html").exists() else PROJECT_ROOT / "index.html"
    return FileResponse(index_path)


@app.get("/{full_path:path}")
def spa_fallback(full_path: str):
    if full_path.startswith(("api/", "uploads/", "images/", "assets/")):
        raise HTTPException(status_code=404, detail="Not found.")
    if (DIST_DIR / "index.html").exists():
        return FileResponse(DIST_DIR / "index.html")
    return FileResponse(PROJECT_ROOT / "index.html", status_code=404)
