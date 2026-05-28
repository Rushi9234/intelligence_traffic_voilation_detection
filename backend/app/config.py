from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    supabase_url: str
    supabase_anon_key: str
    supabase_service_role_key: str
    redis_url: str = "redis://localhost:6379"
    secret_key: str = "changeme"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    model_path: str = "./ai-engine/best.pt"
    confidence_threshold: float = 0.5
    speed_limit_kmh: float = 60.0
    allowed_origins: str = "http://localhost:3000"
    supabase_storage_bucket: str = "violations"
    # SMTP (optional — for send-notice feature)
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = ""
    # Demo mode — if True, assigns demo plates when OCR fails
    demo_mode: bool = False

    class Config:
        env_file = ".env"

    @property
    def origins_list(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",")]


@lru_cache
def get_settings() -> Settings:
    return Settings()
