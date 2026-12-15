import { NavLink } from 'react-router-dom'

export default function Navbar({ user, onLogout }) {
  const links =
    user.role === 'admin'
      ? [
          ['/dashboard', 'Dashboard'],
          ['/manage-rooms', 'Kelola Ruangan'],
          ['/manage-users', 'Kelola Pengguna'],
          ['/rooms', 'Cari Ruangan'],
          ['/team', 'Profil Anggota'],
        ]
      : [
          ['/rooms', 'Cari Ruangan'],
          ['/bookings', 'Peminjaman Saya'],
          ['/team', 'Profil Anggota'],
        ]

  const initials = user.name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()

  return (
    <div className="nav-wrap">
      <header className="nav">
        <div className="brand">
          <span className="mark" aria-hidden="true">TU</span>
          <span>
            TelU <b>Room Booking</b>
          </span>
        </div>
        <nav aria-label="Navigasi utama">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'on' : '')}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="me">
          <div className="who">
            <div className="n">{user.name}</div>
            <div className="r">{user.role}</div>
          </div>
          <div className="av" aria-hidden="true">{initials}</div>
          <button type="button" className="btn ghost sm" onClick={onLogout}>
            Keluar
          </button>
        </div>
      </header>
    </div>
  )
}
