"""Data persistence untuk TelU Room Booking.

Sesuai ketentuan mata kuliah: TIDAK menggunakan database.
Seluruh data di-hardcode sebagai list of dict (JSON/DICT) dan disimpan
di memori proses. Me-restart backend akan mengembalikan data ke kondisi awal.
"""

users = [
    {"id": 1, "name": "Rizky Pratama", "email": "rizky@student.telkomuniversity.ac.id",
     "role": "student", "faculty": "Informatika", "password": "rizky123"},
    {"id": 2, "name": "Dr. Anindita Sari", "email": "anindita@telkomuniversity.ac.id",
     "role": "lecturer", "faculty": "Informatika", "password": "anindita123"},
    {"id": 3, "name": "Bagus Hermawan", "email": "bagus@telkomuniversity.ac.id",
     "role": "admin", "faculty": "Logistik", "password": "bagus123"},
    {"id": 4, "name": "Salsabila Nur", "email": "salsabila@student.telkomuniversity.ac.id",
     "role": "student", "faculty": "Informatika", "password": "salsa123"},
]

rooms = [
    {"id": 1, "code": "TULT-0901", "building": "TULT", "capacity": 40,
     "facilities": ["projector", "ac", "whiteboard"], "status": "available"},
    {"id": 2, "code": "GKU-2103", "building": "Gedung Kuliah Umum", "capacity": 120,
     "facilities": ["projector", "sound system"], "status": "available"},
    {"id": 3, "code": "LAB-RPL-1", "building": "Gedung Panambulai", "capacity": 30,
     "facilities": ["pc", "ac"], "status": "maintenance"},
    {"id": 4, "code": "TULT-1105", "building": "TULT", "capacity": 60,
     "facilities": ["projector", "ac"], "status": "available"},
    {"id": 5, "code": "GKU-1002", "building": "Gedung Kuliah Umum", "capacity": 80,
     "facilities": ["projector", "ac", "whiteboard"], "status": "available"},
]

bookings = [
    {"id": 1, "user_id": 1, "room_id": 1, "date": "2026-12-15",
     "start_time": "08:00", "end_time": "10:00",
     "purpose": "Belajar kelompok Komputasi Awan", "status": "approved"},
    {"id": 2, "user_id": 2, "room_id": 2, "date": "2026-12-15",
     "start_time": "13:00", "end_time": "15:00",
     "purpose": "Kuliah tamu", "status": "pending"},
    {"id": 3, "user_id": 4, "room_id": 4, "date": "2026-12-19",
     "start_time": "08:00", "end_time": "10:00",
     "purpose": "Rapat kerja himpunan mahasiswa", "status": "pending"},
]


def next_id(collection):
    """ID berikutnya untuk sebuah koleksi in-memory."""
    return max((item["id"] for item in collection), default=0) + 1
