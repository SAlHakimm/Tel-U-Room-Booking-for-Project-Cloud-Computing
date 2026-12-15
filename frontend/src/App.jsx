import { useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import SearchRooms from './pages/SearchRooms.jsx'
import BookingForm from './pages/BookingForm.jsx'
import MyBookings from './pages/MyBookings.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import ManageRooms from './pages/ManageRooms.jsx'

const STORAGE_KEY = 'telu.user'

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null')
    } catch {
      return null
    }
  })

  const signIn = (u) => {
    setUser(u)
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(u))
    } catch { /* penyimpanan sesi tidak tersedia */ }
  }

  const signOut = () => {
    setUser(null)
    try {
      sessionStorage.removeItem(STORAGE_KEY)
    } catch { /* abaikan */ }
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Login onLogin={signIn} />} />
      </Routes>
    )
  }

  const isAdmin = user.role === 'admin'
  return (
    <>
      <Navbar user={user} onLogout={signOut} />
      <Routes>
        <Route path="/rooms" element={<SearchRooms />} />
        <Route path="/rooms/:roomId/book" element={<BookingForm user={user} />} />
        <Route path="/bookings" element={<MyBookings user={user} />} />
        {isAdmin && <Route path="/dashboard" element={<AdminDashboard />} />}
        {isAdmin && <Route path="/manage-rooms" element={<ManageRooms />} />}
        <Route path="*" element={<Navigate to={isAdmin ? '/dashboard' : '/rooms'} replace />} />
      </Routes>
    </>
  )
}
