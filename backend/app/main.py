"""TelU Room Booking - REST API (FastAPI).

Komunikasi front-end <-> back-end memakai protokol HTTP (JSON over HTTP).
Tanpa database: seluruh data in-memory pada app/data/seed.py.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routers import bookings, rooms, users

app = FastAPI(
    title="TelU Room Booking API",
    version="0.3.0",
    description="API peminjaman ruangan Telkom University - Tugas Komputasi Awan (Kelompok HOREEE)",
)

# Front-end (Nginx/Vite) berjalan pada origin berbeda, sehingga CORS dibuka.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(users.router)
app.include_router(rooms.router)
app.include_router(bookings.router)


@app.get("/health", tags=["ops"])
def health():
    """Endpoint untuk health check Load Balancer / Auto Scaling Group."""
    return {"status": "ok"}


@app.get("/", tags=["ops"])
def root():
    return {"app": "TelU Room Booking API", "docs": "/docs", "health": "/health"}
