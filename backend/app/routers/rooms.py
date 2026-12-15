import re
from datetime import date as date_type
from fastapi import APIRouter, Depends, HTTPException
from ..data.seed import rooms, bookings, next_id
from ..schemas import RoomIn, RoomOut
from .users import require_admin

router = APIRouter(prefix="/rooms", tags=["rooms"])
HHMM_RE = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")


def overlaps(a_start: str, a_end: str, b_start: str, b_end: str) -> bool:
    """Dua selang waktu beririsan bila mulai salah satu < selesai yang lain."""
    return a_start < b_end and b_start < a_end


def find(room_id: int) -> dict:
    for r in rooms:
        if r["id"] == room_id:
            return r
    raise HTTPException(status_code=404, detail=f"Ruangan {room_id} tidak ditemukan")


@router.get("", response_model=list[RoomOut])
def read_all(
    q: str | None = None,
    building: str | None = None,
    min_capacity: int | None = None,
    facility: str | None = None,
    status: str | None = None,
    date: date_type | None = None,
    start_time: str | None = None,
    end_time: str | None = None,
):
    """Fitur 'Cari ruangan tersedia': filter kata kunci, gedung, kapasitas, fasilitas, status, dan jadwal bebas bentrok."""
    schedule_params = (date, start_time, end_time)
    if any(p is not None for p in schedule_params):
        if any(p is None for p in schedule_params):
            raise HTTPException(
                status_code=422,
                detail="Parameter date, start_time, dan end_time harus diisi bersamaan",
            )
        if not HHMM_RE.match(start_time) or not HHMM_RE.match(end_time):
            raise HTTPException(
                status_code=422,
                detail="Format waktu harus HH:MM (contoh: 08:00)",
            )
        if start_time >= end_time:
            raise HTTPException(
                status_code=422,
                detail="Waktu selesai harus lebih besar daripada waktu mulai",
            )

    rows = rooms
    if q and q.strip():
        needle = q.strip().lower()
        rows = [
            r for r in rows
            if needle in r["code"].lower() or needle in r["building"].lower()
        ]
    if building and building.strip():
        b_needle = building.strip().lower()
        rows = [r for r in rows if b_needle in r["building"].lower()]
    if min_capacity is not None:
        rows = [r for r in rows if r["capacity"] >= min_capacity]
    if facility:
        rows = [r for r in rows if facility.lower() in [f.lower() for f in r["facilities"]]]
    if status:
        rows = [r for r in rows if r["status"] == status]
    if date is not None and start_time is not None and end_time is not None:
        date_str = date.isoformat()
        busy_room_ids = {
            b["room_id"]
            for b in bookings
            if b["date"] == date_str
            and b["status"] == "approved"
            and overlaps(start_time, end_time, b["start_time"], b["end_time"])
        }
        rows = [r for r in rows if r["id"] not in busy_room_ids]
    return rows


@router.get("/{room_id}", response_model=RoomOut)
def read_one(room_id: int):
    return find(room_id)


@router.get("/{room_id}/schedule", tags=["bookings"])
def schedule(room_id: int, date: str):
    """Fitur 'Lihat jadwal ruangan': lintas entitas Booking + Room + User."""
    from ..data.seed import users
    room = find(room_id)
    names = {u["id"]: u["name"] for u in users}
    rows = [b for b in bookings
            if b["room_id"] == room_id and b["date"] == date
            and b["status"] in ("pending", "approved")]
    rows.sort(key=lambda b: b["start_time"])
    return {
        "room": room,
        "date": date,
        "bookings": [dict(b, user_name=names.get(b["user_id"], "?")) for b in rows],
    }


@router.post("", response_model=RoomOut, status_code=201)
def create(payload: RoomIn, _: dict = Depends(require_admin)):
    if any(r["code"].lower() == payload.code.lower() for r in rooms):
        raise HTTPException(status_code=409, detail="Kode ruangan sudah dipakai")
    room = payload.model_dump()
    room["id"] = next_id(rooms)
    rooms.append(room)
    return room


@router.put("/{room_id}", response_model=RoomOut)
def update(room_id: int, payload: RoomIn, _: dict = Depends(require_admin)):
    room = find(room_id)
    if any(r["id"] != room_id and r["code"].lower() == payload.code.lower() for r in rooms):
        raise HTTPException(status_code=409, detail="Kode ruangan sudah dipakai")
    if payload.status == "maintenance":
        today = date_type.today().isoformat()
        if any(
            b["room_id"] == room_id and b["status"] == "approved" and b["date"] >= today
            for b in bookings
        ):
            raise HTTPException(
                status_code=409,
                detail="Tidak dapat mengubah status ke maintenance: ruangan masih memiliki peminjaman approved hari ini atau mendatang",
            )
    room.update(payload.model_dump())
    return room


@router.delete("/{room_id}", status_code=204)
def delete(room_id: int, _: dict = Depends(require_admin)):
    room = find(room_id)
    if any(b["room_id"] == room_id and b["status"] in ("pending", "approved") for b in bookings):
        raise HTTPException(status_code=409,
                            detail="Ruangan masih memiliki peminjaman aktif")
    rooms.remove(room)
