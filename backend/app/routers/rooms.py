from fastapi import APIRouter, HTTPException
from ..data.seed import rooms, bookings, next_id
from ..schemas import RoomIn, RoomOut

router = APIRouter(prefix="/rooms", tags=["rooms"])


def find(room_id: int) -> dict:
    for r in rooms:
        if r["id"] == room_id:
            return r
    raise HTTPException(status_code=404, detail=f"Ruangan {room_id} tidak ditemukan")


@router.get("", response_model=list[RoomOut])
def read_all(building: str | None = None, min_capacity: int | None = None,
             facility: str | None = None, status: str | None = None):
    """Fitur 'Cari ruangan tersedia': filter gedung, kapasitas minimum, fasilitas."""
    rows = rooms
    if building:
        rows = [r for r in rows if building.lower() in r["building"].lower()]
    if min_capacity is not None:
        rows = [r for r in rows if r["capacity"] >= min_capacity]
    if facility:
        rows = [r for r in rows if facility.lower() in [f.lower() for f in r["facilities"]]]
    if status:
        rows = [r for r in rows if r["status"] == status]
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
def create(payload: RoomIn):
    if any(r["code"].lower() == payload.code.lower() for r in rooms):
        raise HTTPException(status_code=409, detail="Kode ruangan sudah dipakai")
    room = payload.model_dump()
    room["id"] = next_id(rooms)
    rooms.append(room)
    return room


@router.put("/{room_id}", response_model=RoomOut)
def update(room_id: int, payload: RoomIn):
    room = find(room_id)
    room.update(payload.model_dump())
    return room


@router.delete("/{room_id}", status_code=204)
def delete(room_id: int):
    room = find(room_id)
    if any(b["room_id"] == room_id and b["status"] in ("pending", "approved") for b in bookings):
        raise HTTPException(status_code=409,
                            detail="Ruangan masih memiliki peminjaman aktif")
    rooms.remove(room)
