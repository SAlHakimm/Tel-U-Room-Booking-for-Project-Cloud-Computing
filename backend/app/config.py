"""Twelve-Factor App (Config): Memuat konfigurasi dari environment variables."""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import List

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent

# Muat .env lokal jika tersedia; fallback ke .env.development untuk pengembangan lokal
_env_file = BASE_DIR / ".env"
_dev_env_file = BASE_DIR / ".env.development"

if _env_file.exists():
    load_dotenv(dotenv_path=_env_file, override=False)
elif _dev_env_file.exists():
    load_dotenv(dotenv_path=_dev_env_file, override=False)


def _parse_origins(raw: str) -> List[str]:
    origins = [item.strip() for item in raw.split(",") if item.strip()]
    return origins or ["*"]


@dataclass(frozen=True)
class Settings:
    app_name: str = field(default_factory=lambda: os.getenv("APP_NAME", "TelU Room Booking API"))
    app_env: str = field(default_factory=lambda: os.getenv("APP_ENV", "development"))
    app_version: str = field(default_factory=lambda: os.getenv("APP_VERSION", "0.4.0"))
    app_host: str = field(default_factory=lambda: os.getenv("APP_HOST", "0.0.0.0"))
    app_port: int = field(default_factory=lambda: int(os.getenv("APP_PORT", "8000")))
    log_level: str = field(default_factory=lambda: os.getenv("LOG_LEVEL", "INFO"))
    cors_origins: List[str] = field(
        default_factory=lambda: _parse_origins(
            os.getenv(
                "CORS_ORIGINS",
                "http://localhost:5173,http://127.0.0.1:5173,https://telu-room-booking-horeee.vercel.app",
            )
        )
    )

    @property
    def is_development(self) -> bool:
        return self.app_env.lower() in {"dev", "development", "local"}


settings = Settings()
