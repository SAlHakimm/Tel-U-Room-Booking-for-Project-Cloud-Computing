"""Suite unit & integration test untuk TelU Room Booking API (in-memory)."""
import copy
import sys
from datetime import date, timedelta
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.data import seed  # noqa: E402
from app.main import app  # noqa: E402
from app.routers import users as users_router  # noqa: E402

INITIAL_USERS = copy.deepcopy(seed.users)
INITIAL_ROOMS = copy.deepcopy(seed.rooms)
INITIAL_BOOKINGS = copy.deepcopy(seed.bookings)

client = TestClient(app)


@pytest.fixture(autouse=True)
def reset_state():
    """Reset seluruh koleksi in-memory dan sesi sebelum setiap test case."""
    seed.users[:] = copy.deepcopy(INITIAL_USERS)
    seed.rooms[:] = copy.deepcopy(INITIAL_ROOMS)
    seed.bookings[:] = copy.deepcopy(INITIAL_BOOKINGS)
    users_router.sessions.clear()
    yield
    users_router.sessions.clear()


def login(email: str, password: str) -> tuple[str, dict]:
    res = client.post("/users/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    body = res.json()
    return body["token"], body["user"]


def auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def future_iso(days: int = 5) -> str:
    return (date.today() + timedelta(days=days)).isoformat()


# ---------------------------------------------------------------------------
# 1. Auth, Logout, & Proteksi Role
# ---------------------------------------------------------------------------


def test_health_and_login_logout():
    assert client.get("/health").status_code == 200

    bad = client.post(
        "/users/login",
        json={"email": "rizky@student.telkomuniversity.ac.id", "password": "salah"},
    )
    assert bad.status_code == 401

    token, user = login("rizky@student.telkomuniversity.ac.id", "rizky123")
    assert user["id"] == 1
    assert user["role"] == "student"
    assert "password" not in user

    # Token valid untuk endpoint terproteksi
    res = client.get("/bookings", headers=auth(token))
    assert res.status_code == 200
    assert all(b["user_id"] == 1 for b in res.json())

    # Logout membatalkan token
    out = client.post("/users/logout", headers=auth(token))
    assert out.status_code == 204
    after = client.get("/bookings", headers=auth(token))
    assert after.status_code == 401


@pytest.mark.parametrize(
    ("method", "path", "payload"),
    [
        ("GET", "/users", None),
        ("GET", "/users/1", None),
        ("PUT", "/users/1", {"name": "Rizky", "email": "rizky@student.telkomuniversity.ac.id", "role": "student", "faculty": "IF"}),
        ("DELETE", "/users/1", None),
        ("POST", "/rooms", {"code": "NEW-1", "building": "TULT", "capacity": 20}),
        ("PUT", "/rooms/1", {"code": "TULT-0901", "building": "TULT", "capacity": 40}),
        ("DELETE", "/rooms/1", None),
        ("GET", "/bookings", None),
        ("GET", "/bookings/1", None),
        ("GET", "/bookings/summary", None),
        ("POST", "/bookings", {"user_id": 1, "room_id": 1, "date": "2026-12-20", "start_time": "08:00", "end_time": "10:00", "purpose": "Test"}),
        ("PUT", "/bookings/2", {"user_id": 2, "room_id": 2, "date": "2026-12-20", "start_time": "13:00", "end_time": "15:00", "purpose": "Test"}),
        ("PATCH", "/bookings/2/status", {"status": "approved"}),
        ("DELETE", "/bookings/2", None),
    ],
)
def test_unauthenticated_endpoints_return_401(method, path, payload):
    res = client.request(method, path, json=payload)
    assert res.status_code == 401


def test_student_forbidden_on_admin_and_other_users_endpoints():
    token, _ = login("rizky@student.telkomuniversity.ac.id", "rizky123")
    headers = auth(token)

    assert client.get("/users", headers=headers).status_code == 403
    assert client.get("/users/2", headers=headers).status_code == 403
    assert (
        client.post(
            "/users",
            json={
                "name": "Admin Palsu",
                "email": "palsu@telkomuniversity.ac.id",
                "role": "admin",
                "faculty": "IF",
                "password": "password123",
            },
            headers=headers,
        ).status_code
        == 403
    )
    assert (
        client.put(
            "/users/1",
            json={
                "name": "Rizky Pratama",
                "email": "rizky@student.telkomuniversity.ac.id",
                "role": "admin",
                "faculty": "Informatika",
            },
            headers=headers,
        ).status_code
        == 403
    )

    assert (
        client.post(
            "/rooms",
            json={"code": "TULT-99", "building": "TULT", "capacity": 20},
            headers=headers,
        ).status_code
        == 403
    )
    assert (
        client.put(
            "/rooms/1",
            json={"code": "TULT-0901", "building": "TULT", "capacity": 45},
            headers=headers,
        ).status_code
        == 403
    )
    assert client.delete("/rooms/5", headers=headers).status_code == 403

    assert client.get("/bookings/summary", headers=headers).status_code == 403
    assert client.get("/bookings?user_id=2", headers=headers).status_code == 403
    assert client.get("/bookings/2", headers=headers).status_code == 403
    assert (
        client.patch(
            "/bookings/2/status", json={"status": "approved"}, headers=headers
        ).status_code
        == 403
    )
    assert (
        client.put(
            "/bookings/2",
            json={
                "user_id": 2,
                "room_id": 2,
                "date": future_iso(),
                "start_time": "13:00",
                "end_time": "15:00",
                "purpose": "Coba ubah punya orang",
            },
            headers=headers,
        ).status_code
        == 403
    )
    assert client.delete("/bookings/2", headers=headers).status_code == 403


def test_admin_user_management_and_self_delete_guard():
    admin_token, admin = login("bagus@telkomuniversity.ac.id", "bagus123")
    headers = auth(admin_token)

    assert client.get("/bookings/summary", headers=headers).status_code == 200
    assert len(client.get("/users?role=student", headers=headers).json()) == 2

    # Admin membuat akun admin baru
    created = client.post(
        "/users",
        json={
            "name": "Admin Kedua",
            "email": "admin2@telkomuniversity.ac.id",
            "role": "admin",
            "faculty": "Logistik",
            "password": "secret123",
        },
        headers=headers,
    )
    assert created.status_code == 201
    new_id = created.json()["id"]

    # Edit user tanpa mengisi ulang kata sandi
    updated = client.put(
        f"/users/{new_id}",
        json={
            "name": "Admin Kedua Edit",
            "email": "admin2@telkomuniversity.ac.id",
            "role": "admin",
            "faculty": "IT",
        },
        headers=headers,
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Admin Kedua Edit"

    # Password lama tetap berlaku
    tok2, _ = login("admin2@telkomuniversity.ac.id", "secret123")
    assert tok2

    # Admin dilarang menghapus akunnya sendiri yang sedang login
    self_del = client.delete(f"/users/{admin['id']}", headers=headers)
    assert self_del.status_code == 409

    # Menghapus user lain berhasil
    assert client.delete(f"/users/{new_id}", headers=headers).status_code == 204


# ---------------------------------------------------------------------------
# 2. Validasi Tanggal & Jam
# ---------------------------------------------------------------------------


def test_booking_date_and_time_validations():
    token, _ = login("rizky@student.telkomuniversity.ac.id", "rizky123")
    headers = auth(token)

    # Tanggal mustahil -> 422 dengan detail berbentuk list
    impossible = client.post(
        "/bookings",
        json={
            "user_id": 1,
            "room_id": 1,
            "date": "2026-02-31",
            "start_time": "08:00",
            "end_time": "10:00",
            "purpose": "Tanggal tidak valid",
        },
        headers=headers,
    )
    assert impossible.status_code == 422
    assert isinstance(impossible.json()["detail"], list)

    # Tanggal lampau -> 422
    past_date = (date.today() - timedelta(days=1)).isoformat()
    past = client.post(
        "/bookings",
        json={
            "user_id": 1,
            "room_id": 1,
            "date": past_date,
            "start_time": "08:00",
            "end_time": "10:00",
            "purpose": "Tanggal kemarin",
        },
        headers=headers,
    )
    assert past.status_code == 422

    # Jam mulai >= jam selesai -> 422
    for start, end in [("10:00", "10:00"), ("12:00", "09:00")]:
        bad_time = client.post(
            "/bookings",
            json={
                "user_id": 1,
                "room_id": 1,
                "date": future_iso(),
                "start_time": start,
                "end_time": end,
                "purpose": "Jam terbalik",
            },
            headers=headers,
        )
        assert bad_time.status_code == 422

    # Validasi parameter filter jadwal di GET /rooms
    assert client.get("/rooms?date=2026-12-20&start_time=08:00").status_code == 422
    assert client.get("/rooms?date=2026-12-20&start_time=12:00&end_time=10:00").status_code == 422
    assert client.get("/rooms?date=2026-02-31&start_time=08:00&end_time=10:00").status_code == 422


# ---------------------------------------------------------------------------
# 3. Validasi Bentrok Slot & Ruangan Maintenance
# ---------------------------------------------------------------------------


def test_slot_conflict_on_create_update_approve_and_maintenance():
    student_token, _ = login("rizky@student.telkomuniversity.ac.id", "rizky123")
    admin_token, _ = login("bagus@telkomuniversity.ac.id", "bagus123")
    s_headers = auth(student_token)
    a_headers = auth(admin_token)

    # Create bentrok dengan booking #1 (room 1, 2026-12-15, 08:00-10:00, approved)
    # Catatan: gunakan tanggal >= hari ini; pada seed, booking #1 berstatus approved di 2026-12-15.
    # Agar independen terhadap hari eksekusi, admin buat & approve slot di tanggal masa depan dulu.
    target_day = future_iso(10)
    b1 = client.post(
        "/bookings",
        json={
            "user_id": 1,
            "room_id": 1,
            "date": target_day,
            "start_time": "08:00",
            "end_time": "10:00",
            "purpose": "Slot utama",
        },
        headers=s_headers,
    )
    assert b1.status_code == 201
    b1_id = b1.json()["id"]
    assert (
        client.patch(
            f"/bookings/{b1_id}/status",
            json={"status": "approved"},
            headers=a_headers,
        ).status_code
        == 200
    )

    # Filter jadwal GET /rooms mengecualikan room 1 pada slot bentrok
    avail = client.get(
        f"/rooms?q=TULT&status=available&date={target_day}&start_time=08:30&end_time=09:30"
    )
    assert avail.status_code == 200
    assert [r["code"] for r in avail.json()] == ["TULT-1105"]

    # Create baru bentrok dengan approved -> 409
    conflict_create = client.post(
        "/bookings",
        json={
            "user_id": 1,
            "room_id": 1,
            "date": target_day,
            "start_time": "09:00",
            "end_time": "11:00",
            "purpose": "Bentrok create",
        },
        headers=s_headers,
    )
    assert conflict_create.status_code == 409

    # Create di ruangan maintenance (room 3: LAB-RPL-1) -> 409
    maint_create = client.post(
        "/bookings",
        json={
            "user_id": 1,
            "room_id": 3,
            "date": target_day,
            "start_time": "13:00",
            "end_time": "15:00",
            "purpose": "Ruangan rusak",
        },
        headers=s_headers,
    )
    assert maint_create.status_code == 409

    # Create 2 booking pending di slot kosong yang saling beririsan
    p1 = client.post(
        "/bookings",
        json={
            "user_id": 1,
            "room_id": 1,
            "date": target_day,
            "start_time": "13:00",
            "end_time": "15:00",
            "purpose": "Pending satu",
        },
        headers=s_headers,
    )
    p2 = client.post(
        "/bookings",
        json={
            "user_id": 1,
            "room_id": 1,
            "date": target_day,
            "start_time": "14:00",
            "end_time": "16:00",
            "purpose": "Pending dua",
        },
        headers=s_headers,
    )
    assert p1.status_code == 201 and p2.status_code == 201
    p1_id, p2_id = p1.json()["id"], p2.json()["id"]

    # Update p1 agar bergeser ke slot bentrok 08:00-10:00 -> 409
    conflict_update = client.put(
        f"/bookings/{p1_id}",
        json={
            "user_id": 1,
            "room_id": 1,
            "date": target_day,
            "start_time": "08:30",
            "end_time": "10:30",
            "purpose": "Geser bentrok",
        },
        headers=s_headers,
    )
    assert conflict_update.status_code == 409

    # Approve p1 -> 200; approve p2 yang beririsan -> 409
    assert (
        client.patch(
            f"/bookings/{p1_id}/status", json={"status": "approved"}, headers=a_headers
        ).status_code
        == 200
    )
    assert (
        client.patch(
            f"/bookings/{p2_id}/status", json={"status": "approved"}, headers=a_headers
        ).status_code
        == 409
    )

    # Room 4 menjadi maintenance -> booking #3 yang pending di room 4 tidak boleh di-approve (409)
    assert (
        client.put(
            "/rooms/4",
            json={
                "code": "TULT-1105",
                "building": "TULT",
                "capacity": 60,
                "facilities": ["projector", "ac"],
                "status": "maintenance",
            },
            headers=a_headers,
        ).status_code
        == 200
    )
    assert (
        client.patch(
            "/bookings/3/status", json={"status": "approved"}, headers=a_headers
        ).status_code
        == 409
    )


# ---------------------------------------------------------------------------
# 4. Alur Lengkap: Register -> Login -> Create -> Edit -> Approve/Reject -> Cancel
# ---------------------------------------------------------------------------


def test_full_end_to_end_booking_lifecycle():
    reg = client.post(
        "/users",
        json={
            "name": "Nadia Putri",
            "email": "nadia@student.telkomuniversity.ac.id",
            "role": "student",
            "faculty": "Informatika",
            "password": "nadia123",
        },
    )
    assert reg.status_code == 201
    user_id = reg.json()["id"]

    user_token, _ = login("nadia@student.telkomuniversity.ac.id", "nadia123")
    admin_token, _ = login("bagus@telkomuniversity.ac.id", "bagus123")
    u_headers = auth(user_token)
    a_headers = auth(admin_token)

    day = future_iso(7)
    created = client.post(
        "/bookings",
        json={
            "user_id": user_id,
            "room_id": 5,
            "date": day,
            "start_time": "09:00",
            "end_time": "11:00",
            "purpose": "Latihan presentasi",
        },
        headers=u_headers,
    )
    assert created.status_code == 201
    booking_id = created.json()["id"]
    assert created.json()["status"] == "pending"

    edited = client.put(
        f"/bookings/{booking_id}",
        json={
            "user_id": user_id,
            "room_id": 5,
            "date": day,
            "start_time": "10:00",
            "end_time": "12:00",
            "purpose": "Latihan presentasi cloud",
        },
        headers=u_headers,
    )
    assert edited.status_code == 200
    assert edited.json()["start_time"] == "10:00"
    assert edited.json()["purpose"] == "Latihan presentasi cloud"

    rejected = client.patch(
        f"/bookings/{booking_id}/status",
        json={"status": "rejected", "rejection_reason": "Ruangan dipakai ujian"},
        headers=a_headers,
    )
    assert rejected.status_code == 200
    assert rejected.json()["status"] == "rejected"
    assert rejected.json()["rejection_reason"] == "Ruangan dipakai ujian"

    # Buat booking kedua -> approve oleh admin -> cancel oleh pemilik
    created2 = client.post(
        "/bookings",
        json={
            "user_id": user_id,
            "room_id": 5,
            "date": day,
            "start_time": "13:00",
            "end_time": "15:00",
            "purpose": "Diskusi kelompok",
        },
        headers=u_headers,
    )
    assert created2.status_code == 201
    b2_id = created2.json()["id"]

    approved = client.patch(
        f"/bookings/{b2_id}/status",
        json={"status": "approved"},
        headers=a_headers,
    )
    assert approved.status_code == 200
    assert approved.json()["status"] == "approved"
    assert approved.json()["user_role"] == "student"
    assert approved.json()["user_faculty"] == "Informatika"

    cancelled = client.delete(f"/bookings/{b2_id}", headers=u_headers)
    assert cancelled.status_code == 204

    my_list = client.get("/bookings", headers=u_headers).json()
    statuses = {b["id"]: b["status"] for b in my_list}
    assert statuses[booking_id] == "rejected"
    assert statuses[b2_id] == "cancelled"


# ---------------------------------------------------------------------------
# 5. CRUD Rooms & Guard Rules
# ---------------------------------------------------------------------------


def test_rooms_crud_duplicate_code_and_active_booking_guards():
    admin_token, _ = login("bagus@telkomuniversity.ac.id", "bagus123")
    headers = auth(admin_token)

    # Create duplikat kode -> 409
    dup_create = client.post(
        "/rooms",
        json={"code": "tult-0901", "building": "TULT", "capacity": 40},
        headers=headers,
    )
    assert dup_create.status_code == 409

    # Create ruangan baru berhasil -> 201
    created = client.post(
        "/rooms",
        json={
            "code": "TULT-1201",
            "building": "TULT",
            "capacity": 45,
            "facilities": ["projector", "ac"],
            "status": "available",
        },
        headers=headers,
    )
    assert created.status_code == 201
    new_room_id = created.json()["id"]

    # Update dengan kode ruangan lain yang sudah ada -> 409
    dup_update = client.put(
        f"/rooms/{new_room_id}",
        json={"code": "GKU-2103", "building": "TULT", "capacity": 45},
        headers=headers,
    )
    assert dup_update.status_code == 409

    # Update room 1 menjadi maintenance ditolak jika ada booking approved >= hari ini
    student_token, _ = login("rizky@student.telkomuniversity.ac.id", "rizky123")
    b_fut = client.post(
        "/bookings",
        json={
            "user_id": 1,
            "room_id": new_room_id,
            "date": future_iso(3),
            "start_time": "08:00",
            "end_time": "10:00",
            "purpose": "Booking aktif",
        },
        headers=auth(student_token),
    )
    assert b_fut.status_code == 201
    b_fut_id = b_fut.json()["id"]
    assert (
        client.patch(
            f"/bookings/{b_fut_id}/status", json={"status": "approved"}, headers=headers
        ).status_code
        == 200
    )

    to_maint = client.put(
        f"/rooms/{new_room_id}",
        json={
            "code": "TULT-1201",
            "building": "TULT",
            "capacity": 45,
            "facilities": ["projector", "ac"],
            "status": "maintenance",
        },
        headers=headers,
    )
    assert to_maint.status_code == 409

    # Delete ruangan yang punya booking aktif -> 409
    assert client.delete(f"/rooms/{new_room_id}", headers=headers).status_code == 409

    # Setelah booking dibatalkan, ruangan bisa dihapus -> 204
    assert client.delete(f"/bookings/{b_fut_id}", headers=headers).status_code == 204
    assert client.delete(f"/rooms/{new_room_id}", headers=headers).status_code == 204
