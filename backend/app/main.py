"""TelU Room Booking - REST API (FastAPI).

Komunikasi front-end <-> back-end memakai protokol HTTP (JSON over HTTP).
Tanpa database: seluruh data in-memory pada app/data/seed.py.
Menerapkan prinsip Twelve-Factor App: Codebase, Dependencies, dan Config.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .routers import bookings, rooms, users

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="API peminjaman ruangan Telkom University - Tugas Komputasi Awan (Kelompok HOREEE)",
)

# Origin CORS diatur melalui environment variable CORS_ORIGINS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(users.router)
app.include_router(rooms.router)
app.include_router(bookings.router)


@app.get("/health", tags=["ops"])
def health():
    """Endpoint untuk health check Load Balancer / Auto Scaling Group."""
    return {"status": "ok", "env": settings.app_env, "version": settings.app_version}


@app.get("/", tags=["ops"])
def root():
    return {
        "app": settings.app_name,
        "env": settings.app_env,
        "docs": "/docs",
        "health": "/health",
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host=settings.app_host,
        port=settings.app_port,
        reload=settings.is_development,
    )
