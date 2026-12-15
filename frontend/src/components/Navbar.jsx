import { NavLink } from 'react-router-dom'

export default function Navbar({ user, onLogout }) {
  const links =
    user.role === 'admin'
      ? [
          ['/dashboard', 'Dashboard'],
          ['/manage-rooms', 'Kelola Ruangan'],
          ['/rooms', 'Cari Ruangan'],
        ]
      : [
          ['/rooms', 'Cari Ruangan'],
          ['/bookings', 'Peminjaman Saya'],
        ]

  const initials = user.name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()

  return (
    <header className="nav">
      <div className="brand">
        <span className="mark">TU</span> TelU <b>Room Booking</b>
      </div>
      <nav>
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
        <div className="av">{initials}</div>
        <button className="btn ghost sm" onClick={onLogout}>
          Keluar
        </button>
      </div>
    </header>
  )
}
