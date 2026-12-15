import { useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { api, clearSession, loadSession, saveSession } from './api/client.js'
import Navbar from './components/Navbar.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import SearchRooms from './pages/SearchRooms.jsx'
import BookingForm from './pages/BookingForm.jsx'
import MyBookings from './pages/MyBookings.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import ManageRooms from './pages/ManageRooms.jsx'
import ManageUsers from './pages/ManageUsers.jsx'
import TeamProfile from './pages/TeamProfile.jsx'

export default function App() {
  const [session, setSession] = useState(() => loadSession())
  const user = session?.user || null

  const signIn = (next) => {
    saveSession(next)
    setSession(next)
  }

  const updateUser = (nextUser) => {
    setSession((prev) => {
      if (!prev) return prev
      const next = { ...prev, user: nextUser }
      saveSession(next)
      return next
    })
  }

  const signOut = async () => {
    try {
      await api.logout()
    } catch { /* abaikan error jaringan/token saat logout */ } finally {
      clearSession()
      setSession(null)
    }
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/register" element={<Register />} />
        <Route path="/team" element={<TeamProfile user={null} />} />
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
        <Route path="/team" element={<TeamProfile user={user} />} />
        {isAdmin && <Route path="/dashboard" element={<AdminDashboard />} />}
        {isAdmin && <Route path="/manage-rooms" element={<ManageRooms />} />}
        {isAdmin && (
          <Route
            path="/manage-users"
            element={<ManageUsers currentUser={user} onSelfUpdate={updateUser} />}
          />
        )}
        <Route path="*" element={<Navigate to={isAdmin ? '/dashboard' : '/rooms'} replace />} />
      </Routes>
    </>
  )
}
