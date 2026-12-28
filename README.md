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
                          |  fetch() JSON over HTTP (+ Authorization: Bearer <token>)
                          v
                    Back-end FastAPI  (REST API, port 8000)
                          |
                          v
                    data/seed.py  (list of dict, in-memory, TANPA database)
```

Front-end dan back-end adalah dua unit deployment terpisah dan hanya
berkomunikasi lewat **protokol HTTP**, sesuai ketentuan soal.

## Fitur Utama

- **Autentikasi & Otorisasi Token In-Memory:** Login mengembalikan token sesi (`secrets.token_urlsafe`), disimpan di `sessionStorage` front-end, dan dikirim lewat header `Authorization: Bearer <token>` dengan dukungan logout.
- **Pencarian Ruangan & Ketersediaan Jadwal:** Filter berdasarkan kata kunci kode/gedung (`q`), gedung, kapasitas minimum, fasilitas, status, serta pengecekan slot bebas bentrok berdasarkan tanggal + jam mulai + jam selesai.
- **Pengajuan Peminjaman & Timeline Visual:** Pemilihan jam dibantu timeline harian visual `07:00–21:00` (status kosong, pending, dan approved), validasi tanggal tidak boleh lampau, serta jam selesai > jam mulai.
- **Kelola Peminjaman Saya:** Ubah pengajuan `pending` lewat modal edit, batalkan peminjaman `pending` maupun `approved` dengan dialog konfirmasi, dan lihat catatan alasan penolakan (`rejection_reason`).
- **Dashboard & Panel Admin:**
  - Ringkasan 4 KPI (Permohonan Pending, Disetujui Hari Ini, Ruangan Maintenance, Total Pengguna).
  - Tab **Antrean Pending** dan **Semua Peminjaman** dengan filter status, tanggal, ruangan, serta info `role` dan `faculty` pemohon.
  - Persetujuan atau penolakan permohonan disertai input alasan penolakan (`rejection_reason`).
  - **Kelola Ruangan** (CRUD ruangan dengan validasi duplikasi kode dan larangan set maintenance saat ada booking `approved`).
  - **Kelola Pengguna** (CRUD akun student/lecturer/admin dengan filter peran serta proteksi agar admin tidak menghapus akun sendiri).
- **UI/UX Responsif:** Mendukung desktop, tablet (`<= 900px`), dan mobile (`<= 600px`) dengan tabel bergulir horizontal dan kontrol aksesibel.

## Autentikasi & Otorisasi

- `POST /users/login` memverifikasi email dan kata sandi, lalu mengembalikan `{ "token": "<token>", "user": { ... } }` dan mencatat `token -> user_id` di memori proses (`sessions` pada `app/routers/users.py`).
- `POST /users/logout` menghapus token aktif dari memori proses.
- Endpoint sensitif dilindungi oleh dependency `get_current_user` dan `require_admin`:
  - **Admin saja:** `POST/PUT/DELETE /rooms`, `GET /bookings/summary`, `PATCH /bookings/{id}/status`, `GET /users`, serta pembuatan akun ber-role `admin` via `POST /users`.
  - **User login (pemilik atau admin):** `GET /bookings`, `GET /bookings/{id}`, `POST/PUT/DELETE /bookings`, `GET /users/{id}`, `PUT/DELETE /users/{id}` (non-admin tidak dapat menaikkan role menjadi `admin`; admin tidak dapat menghapus akun miliknya sendiri).

## Entitas

| Entitas | Atribut |
| --- | --- |
| User | id, name, email, role (student/lecturer/admin), faculty, password |
| Room | id, code, building, capacity, facilities[], status (available/maintenance) |
| Booking | id, user_id, room_id, date, start_time, end_time, purpose, status, rejection_reason |

## Endpoint

| Entitas | Operasi | Method & Path | Akses |
| --- | --- | --- | --- |
| User | Read all / filter | `GET /users?role=&faculty=` | Admin |
| User | Read one | `GET /users/{id}` | Pemilik / Admin |
| User | Create / Register | `POST /users` | Publik (`student`/`lecturer`) / Admin (`admin`) |
| User | Update | `PUT /users/{id}` | Pemilik / Admin |
| User | Delete | `DELETE /users/{id}` | Pemilik / Admin (bukan akun admin sendiri) |
| User | Login | `POST /users/login` | Publik |
| User | Logout | `POST /users/logout` | Login |
| Room | Read all / cari + jadwal | `GET /rooms?q=&building=&min_capacity=&facility=&status=&date=&start_time=&end_time=` | Publik |
| Room | Read one | `GET /rooms/{id}` | Publik |
| Room | Jadwal ruangan | `GET /rooms/{id}/schedule?date=` | Publik |
| Room | Create | `POST /rooms` | Admin |
| Room | Update | `PUT /rooms/{id}` | Admin |
| Room | Delete | `DELETE /rooms/{id}` | Admin |
| Booking | Read all / filter | `GET /bookings?user_id=&room_id=&date=&status=` | Login (milik sendiri / semua untuk Admin) |
| Booking | Read one | `GET /bookings/{id}` | Pemilik / Admin |
| Booking | Create (validasi bentrok) | `POST /bookings` | Login |
| Booking | Update | `PUT /bookings/{id}` | Pemilik / Admin |
| Booking | Batalkan | `DELETE /bookings/{id}` | Pemilik / Admin |
| Booking | Setujui / tolak | `PATCH /bookings/{id}/status` | Admin |
| Dashboard | Ringkasan admin | `GET /bookings/summary` | Admin |
| Ops | Health check (Load Balancer) | `GET /health` | Publik |

Dokumentasi interaktif tersedia di `http://localhost:8000/docs`.

## Menjalankan secara lokal

**Back-end**

```bash
cd backend
python -m pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

**Front-end**

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173
```

Alamat backend diatur lewat `frontend/.env` (lihat `.env.example`):

```text
VITE_API_BASE_URL=http://localhost:8000
```

## Pengujian Otomatis & Build Produksi

**Backend Test (`pytest`)**

```bash
cd backend
python -m pip install pytest
python -m pytest -v
```

**Frontend Build Produksi (`npm run build`)**

```bash
cd frontend
npm run build
```

Hasil build akan ditulis ke `frontend/dist/`.

## Akun contoh

| Email | Kata sandi | Peran |
| --- | --- | --- |
| rizky@student.telkomuniversity.ac.id | rizky123 | student |
| anindita@telkomuniversity.ac.id | anindita123 | lecturer |
| bagus@telkomuniversity.ac.id | bagus123 | admin |

## Deploy ke EC2

`infra/user-data.sh` meng-clone repository, memasang Python, Nginx, service systemd untuk FastAPI, dan konfigurasi Nginx. `infra/monitor.sh` adalah script bash pemantau kesehatan instance dan aplikasi (soal no. 3), dapat dijadwalkan lewat cron tiap 5 menit.

## Catatan

Data berada di memori proses, sehingga me-restart backend mengembalikan data ke kondisi awal. Hal ini sesuai ketentuan mata kuliah (tanpa database) dan menjadi alasan tier data bersama diusulkan pada arsitektur Tugas-11 no. 5.


---

## Penerapan 3 Prinsip Twelve-Factor App (Tugas 13 — SaaS)

1. **Codebase:** Seluruh kode (`backend/`, `frontend/`, `infra/`) dikelola dalam satu repositori Git dengan `.gitignore` agar file konfigurasi lokal (`.env`, `.env.local`) dan artefak build tidak ikut ter-commit.
2. **Dependencies:**
   - **Back-end (Python):** Dideklarasikan secara eksplisit pada `backend/conda.yml` (`conda env create --file=conda.yml` lalu `conda activate telu_room_booking_env`), `backend/requirements.txt`, serta diisolasi menggunakan `backend/Dockerfile`.
   - **Front-end (JavaScript / React):** Dideklarasikan secara eksplisit pada `frontend/package.json` dan `frontend/package-lock.json`, serta diisolasi menggunakan `frontend/Dockerfile` (multi-stage Node + Nginx).
3. **Development Configuration:**
   - **Back-end:** Dikelola melalui `backend/app/config.py` (`python-dotenv`) dengan template `backend/.env.example` dan profil `backend/.env.development`. File `backend/.env` disimpan secara lokal (tidak di-push ke GitHub).
   - **Front-end:** Dikelola melalui `frontend/src/config/env.js` (`import.meta.env`) dengan template `frontend/.env.example`, `frontend/.env.development`, dan `frontend/.env.production`. File `frontend/.env` / `.env.local` disimpan secara lokal (tidak di-push ke GitHub).

## Menjalankan dengan Docker

Salin template konfigurasi terlebih dahulu (file `.env` diabaikan oleh `.gitignore`):

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Lalu jalankan back-end dan front-end sekaligus dengan Docker Compose:

```bash
docker compose up --build
```

- **Front-end:** `http://localhost:5173`
- **Back-end API:** `http://localhost:8000` (Swagger docs: `http://localhost:8000/docs`)
