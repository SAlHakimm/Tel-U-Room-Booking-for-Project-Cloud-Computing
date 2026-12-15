from datetime import date as date_type
from fastapi import APIRouter, Depends, HTTPException
from ..data.seed import bookings, rooms, users, next_id
from ..schemas import BookingIn, BookingOut, StatusIn
from .users import get_current_user, require_admin

router = APIRouter(prefix="/bookings", tags=["bookings"])

ACTIVE = ("pending", "approved")


def find(booking_id: int) -> dict:
    for b in bookings:
        if b["id"] == booking_id:
            return b
    raise HTTPException(status_code=404, detail=f"Peminjaman {booking_id} tidak ditemukan")


def enrich(booking: dict) -> dict:
    """Gabungkan Booking dengan User dan Room agar respons berkonteks lengkap."""
    user = next((u for u in users if u["id"] == booking["user_id"]), None)
    room = next((r for r in rooms if r["id"] == booking["room_id"]), None)
    return dict(booking,
                user_name=user["name"] if user else None,
                user_role=user["role"] if user else None,
                user_faculty=user["faculty"] if user else None,
                room_code=room["code"] if room else None)


def overlaps(a_start: str, a_end: str, b_start: str, b_end: str) -> bool:
    """Dua selang waktu beririsan bila mulai salah satu < selesai yang lain."""
    return a_start < b_end and b_start < a_end


def validate_slot(payload: BookingIn, ignore_id: int | None = None) -> None:
    """Fitur 'Validasi slot bebas bentrok' - dijalankan SEBELUM data ditulis."""
    if payload.date < date_type.today():
        raise HTTPException(status_code=422,
                            detail="Tanggal peminjaman tidak boleh kurang dari hari ini")
    if payload.start_time >= payload.end_time:
        raise HTTPException(status_code=422,
                            detail="Waktu selesai harus lebih besar daripada waktu mulai")

    if not any(u["id"] == payload.user_id for u in users):
        raise HTTPException(status_code=404, detail="Pemohon tidak ditemukan")

    room = next((r for r in rooms if r["id"] == payload.room_id), None)
    if room is None:
        raise HTTPException(status_code=404, detail="Ruangan tidak ditemukan")
    if room["status"] == "maintenance":
        raise HTTPException(status_code=409,
                            detail=f"Ruangan {room['code']} sedang dalam perawatan")

    payload_date_str = payload.date.isoformat()
    for b in bookings:
        if b["id"] == ignore_id or b["room_id"] != payload.room_id:
            continue
        if b["date"] != payload_date_str or b["status"] != "approved":
            continue
        if overlaps(payload.start_time, payload.end_time, b["start_time"], b["end_time"]):
            owner = next((u["name"] for u in users if u["id"] == b["user_id"]), "pengguna lain")
            raise HTTPException(
                status_code=409,
                detail=(f"Slot bentrok: {room['code']} sudah dipesan "
                        f"{b['start_time']}-{b['end_time']} (status approved) atas nama {owner}"))


@router.get("", response_model=list[BookingOut])
def read_all(
    user_id: int | None = None,
    room_id: int | None = None,
    date: str | None = None,
    status: str | None = None,
    current_user: dict = Depends(get_current_user),
):
    rows = bookings
    if current_user["role"] != "admin":
        if user_id is not None and user_id != current_user["id"]:
            raise HTTPException(
                status_code=403,
                detail="Anda hanya dapat melihat peminjaman milik sendiri",
            )
        rows = [b for b in rows if b["user_id"] == current_user["id"]]
    elif user_id is not None:
        rows = [b for b in rows if b["user_id"] == user_id]
    if room_id is not None:
        rows = [b for b in rows if b["room_id"] == room_id]
    if date:
        rows = [b for b in rows if b["date"] == date]
    if status:
        rows = [b for b in rows if b["status"] == status]
    rows = sorted(rows, key=lambda b: (b["date"], b["start_time"]))
    return [enrich(b) for b in rows]


@router.get("/summary", tags=["dashboard"])
def summary(today: str | None = None, _: dict = Depends(require_admin)):
    """Fitur 'Ringkasan dashboard admin' - dihitung dari ketiga koleksi."""
    today = today or date_type.today().isoformat()
    return {
        "date": today,
        "pending_requests": sum(1 for b in bookings if b["status"] == "pending"),
        "approved_today": sum(1 for b in bookings
                              if b["status"] == "approved" and b["date"] == today),
        "rooms_maintenance": sum(1 for r in rooms if r["status"] == "maintenance"),
        "total_rooms": len(rooms),
        "total_users": len(users),
    }


@router.get("/{booking_id}", response_model=BookingOut)
def read_one(booking_id: int, current_user: dict = Depends(get_current_user)):
    booking = find(booking_id)
    if current_user["role"] != "admin" and booking["user_id"] != current_user["id"]:
        raise HTTPException(
            status_code=403,
            detail="Anda hanya dapat melihat peminjaman milik sendiri",
        )
    return enrich(booking)


@router.post("", response_model=BookingOut, status_code=201)
def create(payload: BookingIn, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin" and payload.user_id != current_user["id"]:
        raise HTTPException(status_code=403,
                            detail="Anda hanya dapat membuat peminjaman untuk diri sendiri")
    validate_slot(payload)
    booking = payload.model_dump(mode="json")
    booking["id"] = next_id(bookings)
    booking["status"] = "pending"
    booking["rejection_reason"] = None
    bookings.append(booking)
    return enrich(booking)


@router.put("/{booking_id}", response_model=BookingOut)
def update(booking_id: int, payload: BookingIn, current_user: dict = Depends(get_current_user)):
    booking = find(booking_id)
    if current_user["role"] != "admin" and booking["user_id"] != current_user["id"]:
        raise HTTPException(status_code=403,
                            detail="Anda hanya dapat mengubah peminjaman milik sendiri")
    if current_user["role"] != "admin" and payload.user_id != current_user["id"]:
        raise HTTPException(status_code=403,
                            detail="Tidak dapat memindahkan peminjaman ke pengguna lain")
    if booking["status"] != "pending":
        raise HTTPException(status_code=409,
                            detail="Hanya peminjaman berstatus pending yang dapat disunting")
    validate_slot(payload, ignore_id=booking_id)
    booking.update(payload.model_dump(mode="json"))
    return enrich(booking)


@router.patch("/{booking_id}/status", response_model=BookingOut)
def set_status(booking_id: int, payload: StatusIn, _: dict = Depends(require_admin)):
    """Admin menyetujui atau menolak permohonan."""
    booking = find(booking_id)
    if booking["status"] != "pending":
        raise HTTPException(status_code=409,
                            detail=f"Peminjaman sudah berstatus {booking['status']}")
    if payload.status == "approved":
        room = next((r for r in rooms if r["id"] == booking["room_id"]), None)
        if room is None:
            raise HTTPException(status_code=404, detail="Ruangan tidak ditemukan")
        if room["status"] != "available":
            raise HTTPException(
                status_code=409,
                detail=f"Tidak dapat disetujui: ruangan {room['code']} sedang dalam perawatan",
            )
        for b in bookings:
            if (b["id"] != booking_id and b["room_id"] == booking["room_id"]
                    and b["date"] == booking["date"] and b["status"] == "approved"
                    and overlaps(booking["start_time"], booking["end_time"],
                                 b["start_time"], b["end_time"])):
                raise HTTPException(status_code=409,
                                    detail="Tidak dapat disetujui: slot sudah terisi")
        booking["rejection_reason"] = None
    else:
        reason = payload.rejection_reason.strip() if payload.rejection_reason else None
        booking["rejection_reason"] = reason or None
    booking["status"] = payload.status
    return enrich(booking)


@router.delete("/{booking_id}", status_code=204)
def cancel(booking_id: int, current_user: dict = Depends(get_current_user)):
    """Pembatalan oleh pemohon: status menjadi cancelled, baris tetap tersimpan."""
    booking = find(booking_id)
    if current_user["role"] != "admin" and booking["user_id"] != current_user["id"]:
        raise HTTPException(status_code=403,
                            detail="Anda hanya dapat membatalkan peminjaman milik sendiri")
    if booking["status"] not in ACTIVE:
        raise HTTPException(status_code=409,
                            detail=f"Peminjaman sudah berstatus {booking['status']}")
    booking["status"] = "cancelled"
