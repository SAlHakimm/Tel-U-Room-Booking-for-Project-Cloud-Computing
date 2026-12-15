# TelU Room Booking

Aplikasi web peminjaman ruangan Telkom University.
Tugas mata kuliah **CAK3EAB3 Komputasi Awan dan Terdistribusi** — Kelompok **HOREEE**, Kelas **IF-48-03**.

| Anggota | NIM |
| --- | --- |
| Tiara Fitriannisha | 103012400015 |
| Shidqi Al Hakim | 103012400065 |
| Mutiara Nafiza Ismahani | 103012400413 |
| Muhammad Yafi Ibrahim Al Mishbah | 103012430041 |

## Arsitektur

```
Browser  --HTTP-->  Front-end React (Vite, dilayani Nginx)
                          |
                          |  fetch() JSON over HTTP
                          v
                    Back-end FastAPI  (REST API, port 8000)
                          |
                          v
                    data/seed.py  (list of dict, in-memory, TANPA database)
```

Front-end dan back-end adalah dua unit deployment terpisah dan hanya
berkomunikasi lewat **protokol HTTP**, sesuai ketentuan soal.

## Entitas

| Entitas | Atribut |
| --- | --- |
| User | id, name, email, role (student/lecturer/admin), faculty, password |
| Room | id, code, building, capacity, facilities[], status (available/maintenance) |
| Booking | id, user_id, room_id, date, start_time, end_time, purpose, status |

## Endpoint

| Entitas | Operasi | Method & Path |
| --- | --- | --- |
| User | Read all / filter | `GET /users?role=&faculty=` |
| User | Read one | `GET /users/{id}` |
| User | Create | `POST /users` |
| User | Update | `PUT /users/{id}` |
| User | Delete | `DELETE /users/{id}` |
| User | Login | `POST /users/login` |
| Room | Read all / cari | `GET /rooms?building=&min_capacity=&facility=&status=` |
| Room | Read one | `GET /rooms/{id}` |
| Room | Jadwal ruangan | `GET /rooms/{id}/schedule?date=` |
| Room | Create | `POST /rooms` |
| Room | Update | `PUT /rooms/{id}` |
| Room | Delete | `DELETE /rooms/{id}` |
| Booking | Read all / filter | `GET /bookings?user_id=&room_id=&date=&status=` |
| Booking | Read one | `GET /bookings/{id}` |
| Booking | Create (validasi bentrok) | `POST /bookings` |
| Booking | Update | `PUT /bookings/{id}` |
| Booking | Batalkan | `DELETE /bookings/{id}` |
| Booking | Setujui / tolak | `PATCH /bookings/{id}/status` |
| Dashboard | Ringkasan admin | `GET /bookings/summary` |
| Ops | Health check (Load Balancer) | `GET /health` |

Dokumentasi interaktif tersedia di `http://localhost:8000/docs`.

## Menjalankan secara lokal

**Back-end**

```bash
cd backend
python3 -m pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

**Front-end**

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173
```

Alamat backend diatur lewat `frontend/.env` (lihat `.env.example`):

```
VITE_API_BASE_URL=http://localhost:8000
```

## Akun contoh

| Email | Kata sandi | Peran |
| --- | --- | --- |
| rizky@student.telkomuniversity.ac.id | rizky123 | student |
| anindita@telkomuniversity.ac.id | anindita123 | lecturer |
| bagus@telkomuniversity.ac.id | bagus123 | admin |

## Deploy ke EC2

`infra/user-data.sh` memasang Python, Nginx, service systemd untuk FastAPI, dan
konfigurasi Nginx. `infra/monitor.sh` adalah script bash pemantau kesehatan
instance dan aplikasi (soal no. 3), dapat dijadwalkan lewat cron tiap 5 menit.

## Catatan

Data berada di memori proses, sehingga me-restart backend mengembalikan data ke
kondisi awal. Hal ini sesuai ketentuan mata kuliah (tanpa database) dan menjadi
alasan tier data bersama diusulkan pada arsitektur Tugas-11 no. 5.
