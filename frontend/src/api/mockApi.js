// Engine demo in-memory di sisi klien ketika front-end di-deploy mandiri
// di Vercel PaaS tanpa back-end terpisah (IS_DEMO_MODE === true).

const initialUsers = [
  {
    id: 1,
    name: 'Rizky Pratama',
    email: 'rizky@student.telkomuniversity.ac.id',
    role: 'student',
    faculty: 'Informatika',
    password: 'rizky123',
  },
  {
    id: 2,
    name: 'Dr. Anindita Sari',
    email: 'anindita@telkomuniversity.ac.id',
    role: 'lecturer',
    faculty: 'Informatika',
    password: 'anindita123',
  },
  {
    id: 3,
    name: 'Bagus Hermawan',
    email: 'bagus@telkomuniversity.ac.id',
    role: 'admin',
    faculty: 'Logistik',
    password: 'bagus123',
  },
  {
    id: 4,
    name: 'Salsabila Nur',
    email: 'salsabila@student.telkomuniversity.ac.id',
    role: 'student',
    faculty: 'Informatika',
    password: 'salsa123',
  },
]

const initialRooms = [
  {
    id: 1,
    code: 'TULT-0901',
    building: 'TULT',
    capacity: 40,
    facilities: ['projector', 'ac', 'whiteboard'],
    status: 'available',
  },
  {
    id: 2,
    code: 'GKU-2103',
    building: 'Gedung Kuliah Umum',
    capacity: 120,
    facilities: ['projector', 'sound system'],
    status: 'available',
  },
  {
    id: 3,
    code: 'LAB-RPL-1',
    building: 'Gedung Panambulai',
    capacity: 30,
    facilities: ['pc', 'ac'],
    status: 'maintenance',
  },
  {
    id: 4,
    code: 'TULT-1105',
    building: 'TULT',
    capacity: 60,
    facilities: ['projector', 'ac'],
    status: 'available',
  },
  {
    id: 5,
    code: 'GKU-1002',
    building: 'Gedung Kuliah Umum',
    capacity: 80,
    facilities: ['projector', 'ac', 'whiteboard'],
    status: 'available',
  },
]

function localToday() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function addDays(days) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const users = initialUsers.map((u) => ({ ...u }))
const rooms = initialRooms.map((r) => ({ ...r, facilities: [...r.facilities] }))
const bookings = [
  {
    id: 1,
    user_id: 1,
    room_id: 1,
    date: localToday(),
    start_time: '08:00',
    end_time: '10:00',
    purpose: 'Belajar kelompok Komputasi Awan',
    status: 'approved',
  },
  {
    id: 2,
    user_id: 2,
    room_id: 2,
    date: localToday(),
    start_time: '13:00',
    end_time: '15:00',
    purpose: 'Kuliah tamu',
    status: 'pending',
  },
  {
    id: 3,
    user_id: 4,
    room_id: 4,
    date: addDays(4),
    start_time: '08:00',
    end_time: '10:00',
    purpose: 'Rapat kerja himpunan mahasiswa',
    status: 'pending',
  },
]

const sessions = new Map()
const ACTIVE = new Set(['pending', 'approved'])
const HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/

function nextId(collection) {
  return collection.reduce((max, item) => Math.max(max, item.id), 0) + 1
}

function publicUser(u) {
  const { password, ...rest } = u
  return { ...rest }
}

function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd
}

function getCurrentUser(token) {
  if (!token) throw new Error('Autentikasi diperlukan')
  const uid = sessions.get(token)
  // Jika halaman di-refresh pada mode demo, pulihkan sesi dari sessionStorage bila cocok
  let resolvedId = uid
  if (!resolvedId) {
    try {
      const saved = JSON.parse(sessionStorage.getItem('telu.session') || 'null')
      if (saved?.token === token && saved?.user?.id) {
        resolvedId = saved.user.id
        sessions.set(token, resolvedId)
      }
    } catch { /* abaikan */ }
  }
  const user = users.find((u) => u.id === resolvedId)
  if (!user) throw new Error('Token tidak valid atau sesi telah berakhir')
  return user
}

function requireAdmin(token) {
  const user = getCurrentUser(token)
  if (user.role !== 'admin') throw new Error('Akses khusus admin')
  return user
}

function enrichBooking(b) {
  const user = users.find((u) => u.id === b.user_id)
  const room = rooms.find((r) => r.id === b.room_id)
  return {
    ...b,
    user_name: user ? user.name : null,
    user_role: user ? user.role : null,
    user_faculty: user ? user.faculty : null,
    room_code: room ? room.code : null,
  }
}

function validateBookingSlot(payload, ignoreId = null) {
  if (!payload.date || payload.date < localToday()) {
    throw new Error('Tanggal peminjaman tidak boleh kurang dari hari ini')
  }
  if (!HHMM_RE.test(payload.start_time) || !HHMM_RE.test(payload.end_time)) {
    throw new Error('Format waktu harus HH:MM (contoh: 08:00)')
  }
  if (payload.start_time >= payload.end_time) {
    throw new Error('Waktu selesai harus lebih besar daripada waktu mulai')
  }
  if (!users.some((u) => u.id === Number(payload.user_id))) {
    throw new Error('Pemohon tidak ditemukan')
  }
  const room = rooms.find((r) => r.id === Number(payload.room_id))
  if (!room) throw new Error('Ruangan tidak ditemukan')
  if (room.status === 'maintenance') {
    throw new Error(`Ruangan ${room.code} sedang dalam perawatan`)
  }
  for (const b of bookings) {
    if (b.id === ignoreId || b.room_id !== Number(payload.room_id)) continue
    if (b.date !== payload.date || b.status !== 'approved') continue
    if (overlaps(payload.start_time, payload.end_time, b.start_time, b.end_time)) {
      const owner = users.find((u) => u.id === b.user_id)?.name || 'pengguna lain'
      throw new Error(
        `Slot bentrok: ${room.code} sudah dipesan ${b.start_time}-${b.end_time} (status approved) atas nama ${owner}`
      )
    }
  }
}

export const mockApi = {
  async login(email, password) {
    const found = users.find(
      (u) => u.email.toLowerCase() === String(email).trim().toLowerCase() && u.password === password
    )
    if (!found) throw new Error('Email atau kata sandi salah')
    const token = `demo-${found.id}-${Math.random().toString(36).slice(2, 10)}`
    sessions.set(token, found.id)
    return { token, token_type: 'bearer', user: publicUser(found) }
  },

  async logout(token) {
    if (token) sessions.delete(token)
    return null
  },

  async register(payload, token) {
    const caller = token ? (() => { try { return getCurrentUser(token) } catch { return null } })() : null
    if (users.some((u) => u.email.toLowerCase() === String(payload.email).trim().toLowerCase())) {
      throw new Error('Email sudah terdaftar')
    }
    if (payload.role === 'admin' && caller?.role !== 'admin') {
      throw new Error('Akun admin hanya dapat dibuat oleh admin')
    }
    if (!payload.password || payload.password.length < 6) {
      throw new Error('Kata sandi minimal 6 karakter')
    }
    const created = {
      id: nextId(users),
      name: String(payload.name || '').trim(),
      email: String(payload.email || '').trim(),
      role: payload.role || 'student',
      faculty: String(payload.faculty || '').trim(),
      password: payload.password,
    }
    users.push(created)
    return publicUser(created)
  },

  async listUsers(filters = {}, token) {
    requireAdmin(token)
    let rows = users
    if (filters.role) rows = rows.filter((u) => u.role === filters.role)
    if (filters.faculty) {
      rows = rows.filter((u) => u.faculty.toLowerCase() === filters.faculty.toLowerCase())
    }
    return rows.map(publicUser)
  },

  async createUser(payload, token) {
    requireAdmin(token)
    return this.register(payload, token)
  },

  async updateUser(id, payload, token) {
    const caller = getCurrentUser(token)
    const uid = Number(id)
    if (caller.role !== 'admin' && caller.id !== uid) {
      throw new Error('Tidak memiliki izin mengubah data pengguna ini')
    }
    const target = users.find((u) => u.id === uid)
    if (!target) throw new Error(`User ${id} tidak ditemukan`)
    if (payload.role === 'admin' && caller.role !== 'admin') {
      throw new Error('Peran admin hanya dapat ditetapkan oleh admin')
    }
    if (
      users.some(
        (u) => u.id !== uid && u.email.toLowerCase() === String(payload.email).trim().toLowerCase()
      )
    ) {
      throw new Error('Email sudah digunakan pengguna lain')
    }
    target.name = String(payload.name || target.name).trim()
    target.email = String(payload.email || target.email).trim()
    target.faculty = String(payload.faculty || target.faculty).trim()
    if (payload.role && caller.role === 'admin') target.role = payload.role
    if (payload.password) target.password = payload.password
    return publicUser(target)
  },

  async deleteUser(id, token) {
    const caller = requireAdmin(token)
    const uid = Number(id)
    if (caller.id === uid) {
      throw new Error('Admin tidak dapat menghapus akunnya sendiri yang sedang aktif')
    }
    const idx = users.findIndex((u) => u.id === uid)
    if (idx === -1) throw new Error(`User ${id} tidak ditemukan`)
    users.splice(idx, 1)
    return null
  },

  async listRooms(filters = {}) {
    const { q, building, min_capacity, facility, status, date, start_time, end_time } = filters
    const sched = [date, start_time, end_time]
    if (sched.some(Boolean)) {
      if (sched.some((v) => !v)) {
        throw new Error('Parameter date, start_time, dan end_time harus diisi bersamaan')
      }
      if (!HHMM_RE.test(start_time) || !HHMM_RE.test(end_time)) {
        throw new Error('Format waktu harus HH:MM (contoh: 08:00)')
      }
      if (start_time >= end_time) {
        throw new Error('Waktu selesai harus lebih besar daripada waktu mulai')
      }
    }

    let rows = [...rooms]
    if (q && q.trim()) {
      const needle = q.trim().toLowerCase()
      rows = rows.filter(
        (r) => r.code.toLowerCase().includes(needle) || r.building.toLowerCase().includes(needle)
      )
    }
    if (building && building.trim()) {
      const bNeedle = building.trim().toLowerCase()
      rows = rows.filter((r) => r.building.toLowerCase().includes(bNeedle))
    }
    if (min_capacity !== '' && min_capacity !== undefined && min_capacity !== null) {
      const minCap = Number(min_capacity)
      if (!Number.isNaN(minCap)) rows = rows.filter((r) => r.capacity >= minCap)
    }
    if (facility) {
      const fac = facility.toLowerCase()
      rows = rows.filter((r) => r.facilities.some((f) => f.toLowerCase() === fac))
    }
    if (status) rows = rows.filter((r) => r.status === status)
    if (date && start_time && end_time) {
      const busyIds = new Set(
        bookings
          .filter(
            (b) =>
              b.date === date &&
              b.status === 'approved' &&
              overlaps(start_time, end_time, b.start_time, b.end_time)
          )
          .map((b) => b.room_id)
      )
      rows = rows.filter((r) => !busyIds.has(r.id))
    }
    return rows.map((r) => ({ ...r, facilities: [...r.facilities] }))
  },

  async getRoom(id) {
    const room = rooms.find((r) => r.id === Number(id))
    if (!room) throw new Error(`Ruangan ${id} tidak ditemukan`)
    return { ...room, facilities: [...room.facilities] }
  },

  async createRoom(payload, token) {
    requireAdmin(token)
    if (rooms.some((r) => r.code.toLowerCase() === String(payload.code).trim().toLowerCase())) {
      throw new Error('Kode ruangan sudah dipakai')
    }
    const created = {
      id: nextId(rooms),
      code: String(payload.code).trim(),
      building: String(payload.building).trim(),
      capacity: Number(payload.capacity),
      facilities: Array.isArray(payload.facilities) ? payload.facilities : [],
      status: payload.status || 'available',
    }
    rooms.push(created)
    return { ...created, facilities: [...created.facilities] }
  },

  async updateRoom(id, payload, token) {
    requireAdmin(token)
    const rid = Number(id)
    const room = rooms.find((r) => r.id === rid)
    if (!room) throw new Error(`Ruangan ${id} tidak ditemukan`)
    if (
      rooms.some(
        (r) => r.id !== rid && r.code.toLowerCase() === String(payload.code).trim().toLowerCase()
      )
    ) {
      throw new Error('Kode ruangan sudah dipakai ruangan lain')
    }
    if (payload.status === 'maintenance') {
      const today = localToday()
      const hasApproved = bookings.some(
        (b) => b.room_id === rid && b.status === 'approved' && b.date >= today
      )
      if (hasApproved) {
        throw new Error('Ruangan tidak dapat diubah ke maintenance karena masih memiliki peminjaman disetujui')
      }
    }
    room.code = String(payload.code).trim()
    room.building = String(payload.building).trim()
    room.capacity = Number(payload.capacity)
    room.facilities = Array.isArray(payload.facilities) ? payload.facilities : []
    room.status = payload.status || room.status
    return { ...room, facilities: [...room.facilities] }
  },

  async deleteRoom(id, token) {
    requireAdmin(token)
    const rid = Number(id)
    const idx = rooms.findIndex((r) => r.id === rid)
    if (idx === -1) throw new Error(`Ruangan ${id} tidak ditemukan`)
    if (bookings.some((b) => b.room_id === rid && ACTIVE.has(b.status))) {
      throw new Error('Ruangan masih memiliki peminjaman aktif')
    }
    rooms.splice(idx, 1)
    return null
  },

  async roomSchedule(id, date) {
    const room = await this.getRoom(id)
    const rows = bookings
      .filter((b) => b.room_id === Number(id) && b.date === date && ACTIVE.has(b.status))
      .sort((a, b) => a.start_time.localeCompare(b.start_time))
      .map((b) => enrichBooking(b))
    return { room, date, bookings: rows }
  },

  async listBookings(filters = {}, token) {
    const caller = getCurrentUser(token)
    let rows = bookings
    if (caller.role !== 'admin') {
      if (filters.user_id && Number(filters.user_id) !== caller.id) {
        throw new Error('Anda hanya dapat melihat peminjaman milik sendiri')
      }
      rows = rows.filter((b) => b.user_id === caller.id)
    } else if (filters.user_id) {
      rows = rows.filter((b) => b.user_id === Number(filters.user_id))
    }
    if (filters.room_id) rows = rows.filter((b) => b.room_id === Number(filters.room_id))
    if (filters.date) rows = rows.filter((b) => b.date === filters.date)
    if (filters.status) rows = rows.filter((b) => b.status === filters.status)
    return [...rows]
      .sort((a, b) => `${a.date} ${a.start_time}`.localeCompare(`${b.date} ${b.start_time}`))
      .map(enrichBooking)
  },

  async createBooking(payload, token) {
    const caller = getCurrentUser(token)
    if (caller.role !== 'admin' && Number(payload.user_id) !== caller.id) {
      throw new Error('Anda hanya dapat mengajukan peminjaman atas nama sendiri')
    }
    validateBookingSlot(payload)
    const created = {
      id: nextId(bookings),
      user_id: Number(payload.user_id),
      room_id: Number(payload.room_id),
      date: payload.date,
      start_time: payload.start_time,
      end_time: payload.end_time,
      purpose: String(payload.purpose || '').trim(),
      status: 'pending',
    }
    bookings.push(created)
    return enrichBooking(created)
  },

  async updateBooking(id, payload, token) {
    const caller = getCurrentUser(token)
    const bid = Number(id)
    const booking = bookings.find((b) => b.id === bid)
    if (!booking) throw new Error(`Peminjaman ${id} tidak ditemukan`)
    if (caller.role !== 'admin' && booking.user_id !== caller.id) {
      throw new Error('Anda hanya dapat menyunting peminjaman milik sendiri')
    }
    if (booking.status !== 'pending') {
      throw new Error('Hanya peminjaman berstatus pending yang dapat disunting')
    }
    validateBookingSlot(payload, bid)
    booking.room_id = Number(payload.room_id)
    booking.date = payload.date
    booking.start_time = payload.start_time
    booking.end_time = payload.end_time
    booking.purpose = String(payload.purpose || '').trim()
    return enrichBooking(booking)
  },

  async cancelBooking(id, token) {
    const caller = getCurrentUser(token)
    const bid = Number(id)
    const booking = bookings.find((b) => b.id === bid)
    if (!booking) throw new Error(`Peminjaman ${id} tidak ditemukan`)
    if (caller.role !== 'admin' && booking.user_id !== caller.id) {
      throw new Error('Anda hanya dapat membatalkan peminjaman milik sendiri')
    }
    if (!ACTIVE.has(booking.status)) {
      throw new Error(`Peminjaman sudah berstatus ${booking.status}`)
    }
    booking.status = 'cancelled'
    return null
  },

  async decide(id, status, rejection_reason, token) {
    requireAdmin(token)
    const bid = Number(id)
    const booking = bookings.find((b) => b.id === bid)
    if (!booking) throw new Error(`Peminjaman ${id} tidak ditemukan`)
    if (booking.status !== 'pending') {
      throw new Error(`Peminjaman sudah berstatus ${booking.status}`)
    }
    if (status === 'approved') {
      const room = rooms.find((r) => r.id === booking.room_id)
      if (!room) throw new Error('Ruangan tidak ditemukan')
      if (room.status === 'maintenance') {
        throw new Error(`Tidak dapat disetujui: ruangan ${room.code} sedang dalam perawatan`)
      }
      for (const b of bookings) {
        if (
          b.id !== bid &&
          b.room_id === booking.room_id &&
          b.date === booking.date &&
          b.status === 'approved' &&
          overlaps(booking.start_time, booking.end_time, b.start_time, b.end_time)
        ) {
          throw new Error('Tidak dapat disetujui: slot sudah terisi')
        }
      }
      delete booking.rejection_reason
    } else if (status === 'rejected') {
      booking.rejection_reason = rejection_reason?.trim() || 'Ditolak oleh admin'
    }
    booking.status = status
    return enrichBooking(booking)
  },

  async summary(today, token) {
    requireAdmin(token)
    const targetDay = today || localToday()
    return {
      date: targetDay,
      pending_requests: bookings.filter((b) => b.status === 'pending').length,
      approved_today: bookings.filter((b) => b.status === 'approved' && b.date === targetDay)
        .length,
      rooms_maintenance: rooms.filter((r) => r.status === 'maintenance').length,
      total_rooms: rooms.length,
      total_users: users.length,
    }
  },
}
