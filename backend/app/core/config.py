from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "StyleGen AI"
    environment: str = "development"
    cors_origins: str = "http://localhost:8000,http://127.0.0.1:8000"

    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    comfyui_url: str = "http://127.0.0.1:8188"
    comfyui_checkpoint: str = "v1-5-pruned-emaonly.safetensors"
    comfyui_timeout_seconds: int = 1200
    comfyui_poll_interval_seconds: float = 1.0

    database_url: str = "sqlite:///./backend/stylegen.db"
    uploads_dir: str = "uploads"
    jwt_secret: str = "change-this-development-secret"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
