import { Link } from 'react-router-dom'
import { IS_DEMO_MODE } from '../api/client.js'
import { IconArrowLeft, IconBuilding, IconUsers } from '../components/Icons.jsx'

const MEMBERS = [
  {
    name: 'Tiara Fitriannisha',
    nim: '103012400015',
    initials: 'TF',
    tone: 'tone-crimson',
    contribution: '25%',
    role: 'Analisis Kebutuhan, Dokumentasi Arsitektur & Pengujian QA',
    focus: 'Perancangan alur bisnis peminjaman ruangan, validasi skenario bentrok jadwal, serta penyusunan dokumentasi arsitektur cloud.',
  },
  {
    name: 'Shidqi Al Hakim',
    nim: '103012400065',
    initials: 'SA',
    tone: 'tone-navy',
    contribution: '25%',
    role: 'Full-Stack Integration, REST API & Deployment Cloud/PaaS',
    focus: 'Integrasi komunikasi HTTP front-end & back-end, autentikasi token, konfigurasi GitHub, serta deployment PaaS di Vercel.',
  },
  {
    name: 'Mutiara Nafiza Ismahani',
    nim: '103012400413',
    initials: 'MN',
    tone: 'tone-teal',
    contribution: '25%',
    role: 'UI/UX Design System, Komponen Frontend & Responsivitas',
    focus: 'Perancangan antarmuka React, sistem warna Telkom University, timeline jadwal harian visual, dan tata letak responsif.',
  },
  {
    name: 'Muhammad Yafi Ibrahim Al Mishbah',
    nim: '103012430041',
    initials: 'MY',
    tone: 'tone-amber',
    contribution: '25%',
    role: 'Backend FastAPI, Validasi Slot Bentrok & Monitoring Sistem',
    focus: 'Implementasi endpoint REST API FastAPI, pemodelan skema Pydantic v2, logika deteksi bentrok, serta skrip infrastruktur.',
  },
]

export default function TeamProfile({ user }) {
  return (
    <>
      {!user && (
        <div className="nav-wrap">
          <header className="nav">
            <div className="brand">
              <span className="mark" aria-hidden="true">TU</span>
              <span>
                TelU <b>Room Booking</b>
              </span>
            </div>
            <div className="me">
              <Link className="btn ghost sm" to="/">
                Masuk
              </Link>
              <Link className="btn sm" to="/register">
                Daftar
              </Link>
            </div>
          </header>
        </div>
      )}

      <main className="page">
        <section className="card team-hero">
          <div className="team-hero-top">
            <div>
              <div className="team-badges">
                <span className="tag bad">CAK3EAB3 — Komputasi Awan dan Terdistribusi</span>
                <span className="tag info">Tugas-12 · PaaS (Vercel)</span>
                {IS_DEMO_MODE && <span className="tag ok">Live PaaS Demo</span>}
              </div>
              <h1>Profil Anggota Kelompok HOREEE</h1>
              <p className="lead">
                Kelas <b>IF-48-03</b> · Dosen: <b>EMJ</b> · Program Studi S1 Informatika, Fakultas
                Informatika, Universitas Telkom Bandung (2026)
              </p>
            </div>
            <div className="team-hero-actions">
              <Link className="btn" to={user ? '/rooms' : '/'}>
                <IconArrowLeft />
                {user ? 'Kembali ke Cari Ruangan' : 'Buka Aplikasi / Masuk'}
              </Link>
            </div>
          </div>

          <div className="team-meta-row">
            <div className="team-meta-pill">
              <IconUsers size={15} />
              <span>4 Anggota Aktif · Total Kontribusi 100%</span>
            </div>
            <div className="team-meta-pill">
              <IconBuilding size={15} />
              <span>Aplikasi: TelU Room Booking (React 18 + Vite 5 + FastAPI)</span>
            </div>
          </div>
        </section>

        <section className="team-section" aria-label="Daftar anggota kelompok">
          <div className="results-bar">
            <h2>Daftar Anggota Kelompok</h2>
            <span className="muted">Setiap anggota berkontribusi 25% pada pengembangan aplikasi</span>
          </div>
          <div className="team-grid">
            {MEMBERS.map((m, idx) => (
              <article className="card member-card" key={m.nim}>
                <div className="member-top">
                  <div className={`member-avatar ${m.tone}`} aria-hidden="true">
                    {m.initials}
                  </div>
                  <div className="grow">
                    <div className="member-name-row">
                      <h3>{m.name}</h3>
                      <span className="tag ok">Kontribusi {m.contribution}</span>
                    </div>
                    <div className="member-nim mono">NIM {m.nim}</div>
                  </div>
                </div>
                <div className="member-role">{m.role}</div>
                <p className="member-focus">{m.focus}</p>
                <div className="member-foot">
                  <span className="muted">Anggota #{idx + 1}</span>
                  <span className="role-pill student">IF-48-03</span>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="card team-summary">
          <div className="lbl">Tentang Aplikasi yang Di-deploy</div>
          <div className="team-stack-grid">
            <div>
              <h3>TelU Room Booking</h3>
              <p className="muted" style={{ fontSize: '13.5px', margin: '6px 0 0' }}>
                Aplikasi web peminjaman ruangan Telkom University untuk mencari ruangan berdasarkan
                gedung, kapasitas, fasilitas, dan ketersediaan jadwal bebas bentrok, mengelola
                permohonan peminjaman, serta dashboard persetujuan admin.
              </p>
            </div>
            <div className="team-stack-pills">
              <span className="facility-badge">React 18 + React Router v6</span>
              <span className="facility-badge">Vite 5 (Static SPA Build)</span>
              <span className="facility-badge">FastAPI REST API (Backend)</span>
              <span className="facility-badge">Vercel PaaS (Production)</span>
              <span className="facility-badge">In-Memory Data Persistence</span>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}
