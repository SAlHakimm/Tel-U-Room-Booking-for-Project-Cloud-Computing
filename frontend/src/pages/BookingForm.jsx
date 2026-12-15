import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../api/client.js'
import { IconArrowLeft, IconCalendar } from '../components/Icons.jsx'
import Message from '../components/Message.jsx'
import StatusTag from '../components/StatusTag.jsx'
import { getLocalToday } from '../utils/date.js'

const TIMELINE_HOURS = Array.from({ length: 14 }, (_, idx) => {
  const start = String(7 + idx).padStart(2, '0') + ':00'
  const end = String(8 + idx).padStart(2, '0') + ':00'
  return { start, end }
})

export default function BookingForm({ user }) {
  const { roomId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const today = getLocalToday()

  const prefilledDate = searchParams.get('date') || ''
  const prefilledStart = searchParams.get('start_time') || ''
  const prefilledEnd = searchParams.get('end_time') || ''
  const hasPrefill = Boolean(prefilledDate && prefilledStart && prefilledEnd)

  const [room, setRoom] = useState(null)
  const [loadingRoom, setLoadingRoom] = useState(true)
  const [form, setForm] = useState({
    date: prefilledDate || today,
    start_time: prefilledStart || '08:00',
    end_time: prefilledEnd || '10:00',
    purpose: '',
  })
  const [schedule, setSchedule] = useState([])
  const [loadingSchedule, setLoadingSchedule] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setLoadingRoom(true)
    api
      .getRoom(roomId)
      .then(setRoom)
      .catch((e) => setError(e.message))
      .finally(() => setLoadingRoom(false))
  }, [roomId])

  useEffect(() => {
    if (!form.date) {
      setSchedule([])
      return
    }
    setLoadingSchedule(true)
    api
      .roomSchedule(roomId, form.date)
      .then((d) => setSchedule(d.bookings))
      .catch(() => setSchedule([]))
      .finally(() => setLoadingSchedule(false))
  }, [roomId, form.date])

  const set = (k) => (e) => setForm((prev) => ({ ...prev, [k]: e.target.value }))

  const pickSlot = (slotStart, slotEnd) => {
    setError('')
    setForm((prev) => ({ ...prev, start_time: slotStart, end_time: slotEnd }))
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')

    if (form.date < today) {
      setError('Tanggal peminjaman tidak boleh kurang dari hari ini.')
      return
    }
    if (form.start_time >= form.end_time) {
      setError('Waktu selesai harus lebih besar daripada waktu mulai.')
      return
    }

    setBusy(true)
    try {
      await api.createBooking({
        ...form,
        purpose: form.purpose.trim(),
        user_id: user.id,
        room_id: Number(roomId),
      })
      setInfo('Permohonan terkirim dengan status pending.')
      setTimeout(() => navigate('/bookings'), 750)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1>Ajukan Permohonan Peminjaman</h1>
          <p className="lead">
            Slot yang bentrok dengan jadwal disetujui ditolak otomatis saat pengajuan
          </p>
        </div>
        <button type="button" className="btn ghost sm" onClick={() => navigate('/rooms')}>
          <IconArrowLeft size={14} />
          <span>Kembali ke Daftar Ruangan</span>
        </button>
      </div>

      <div className="row">
        <form className="card grow" onSubmit={submit}>
          <div className="lbl">Detail Peminjaman</div>

          {hasPrefill && (
            <div className="banner-info">
              <IconCalendar size={15} />
              <span>
                Jadwal terisi otomatis dari filter pencarian ({prefilledDate}, {prefilledStart}–{prefilledEnd}).
              </span>
            </div>
          )}

          <label htmlFor="book-room">Ruangan</label>
          <input
            id="book-room"
            readOnly
            value={
              loadingRoom
                ? 'Memuat ruangan...'
                : room
                  ? `${room.code} — ${room.building} (${room.capacity} orang)`
                  : 'Ruangan tidak tersedia'
            }
          />

          <label htmlFor="book-date">Tanggal</label>
          <input
            id="book-date"
            type="date"
            min={today}
            value={form.date}
            onChange={set('date')}
            required
          />

          <div className="grid2">
            <div>
              <label htmlFor="book-start">Waktu Mulai</label>
              <input
                id="book-start"
                type="time"
                value={form.start_time}
                onChange={set('start_time')}
                required
              />
            </div>
            <div>
              <label htmlFor="book-end">Waktu Selesai</label>
              <input
                id="book-end"
                type="time"
                value={form.end_time}
                onChange={set('end_time')}
                required
              />
            </div>
          </div>

          <Message error={error} info={info} />

          <label htmlFor="book-purpose">Keperluan</label>
          <textarea
            id="book-purpose"
            rows={3}
            value={form.purpose}
            onChange={set('purpose')}
            placeholder="Jelaskan kegiatan atau keperluan penggunaan ruangan"
            minLength={3}
            required
          />

          <div className="actions">
            <button type="submit" className="btn" disabled={busy || loadingRoom}>
              {busy ? 'Menyimpan...' : 'Kirim Permohonan'}
            </button>
            <button
              type="button"
              className="btn ghost"
              onClick={() => navigate('/rooms')}
              disabled={busy}
            >
              Batal
            </button>
          </div>
        </form>

        <aside className="card side wide">
          <div className="lbl">
            Timeline {room?.code || '...'} — <span className="mono">{form.date}</span>
          </div>

          <div className="timeline-legend" aria-label="Legenda status slot">
            <span className="legend-item">
              <span className="legend-dot free" aria-hidden="true" /> Kosong
            </span>
            <span className="legend-item">
              <span className="legend-dot pending" aria-hidden="true" /> Pending
            </span>
            <span className="legend-item">
              <span className="legend-dot approved" aria-hidden="true" /> Approved
            </span>
            <span className="legend-item">
              <span className="legend-dot selected" aria-hidden="true" /> Pilihan Anda
            </span>
          </div>

          {loadingSchedule ? (
            <div className="loading-state" role="status" aria-live="polite">
              Memuat jadwal...
            </div>
          ) : (
            <div className="timeline-grid" aria-label="Timeline slot jam 07:00 sampai 21:00">
              {TIMELINE_HOURS.map(({ start, end }) => {
                const hits = schedule.filter((b) => b.start_time < end && start < b.end_time)
                const approvedHit = hits.find((b) => b.status === 'approved')
                const pendingHit = hits.find((b) => b.status === 'pending')
                const activeHit = approvedHit || pendingHit
                const isSelected =
                  form.start_time &&
                  form.end_time &&
                  form.start_time < form.end_time &&
                  form.start_time < end &&
                  start < form.end_time

                if (activeHit) {
                  const tone = approvedHit ? 'approved' : 'pending'
                  return (
                    <div key={start} className={`t-slot ${tone}`}>
                      <span className="t-hour">
                        {start}–{end}
                      </span>
                      <span className="t-info" title={activeHit.purpose}>
                        {activeHit.purpose}
                      </span>
                      <StatusTag value={tone} />
                    </div>
                  )
                }

                return (
                  <button
                    key={start}
                    type="button"
                    className={`t-slot free ${isSelected ? 'selected' : ''}`}
                    onClick={() => pickSlot(start, end)}
                  >
                    <span className="t-hour">
                      {start}–{end}
                    </span>
                    <span className="t-info muted">
                      {isSelected ? 'Dipilih' : 'Tersedia — klik untuk pilih'}
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          <p className="hint">
            Slot <b>approved</b> tidak dapat dipesan; klik slot kosong untuk mengisi jam otomatis.
          </p>
        </aside>
      </div>
    </main>
  )
}
