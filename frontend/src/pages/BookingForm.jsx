import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api/client.js'
import Message from '../components/Message.jsx'
import StatusTag from '../components/StatusTag.jsx'

const TODAY = new Date().toISOString().slice(0, 10)

export default function BookingForm({ user }) {
  const { roomId } = useParams()
  const navigate = useNavigate()
  const [room, setRoom] = useState(null)
  const [form, setForm] = useState({
    date: TODAY,
    start_time: '08:00',
    end_time: '10:00',
    purpose: '',
  })
  const [schedule, setSchedule] = useState([])
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  useEffect(() => {
    api.getRoom(roomId).then(setRoom).catch((e) => setError(e.message))
  }, [roomId])

  useEffect(() => {
    api
      .roomSchedule(roomId, form.date)
      .then((d) => setSchedule(d.bookings))
      .catch(() => setSchedule([]))
  }, [roomId, form.date])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')
    try {
      await api.createBooking({ ...form, user_id: user.id, room_id: Number(roomId) })
      setInfo('Permohonan terkirim dengan status pending.')
      setTimeout(() => navigate('/bookings'), 900)
    } catch (err) {
      // Backend menolak slot bentrok SEBELUM data ditulis.
      setError(err.message)
    }
  }

  return (
    <main className="page">
      <h1>Ajukan Permohonan Peminjaman</h1>
      <p className="lead">Slot yang bentrok ditolak saat pengajuan, bukan setelah menunggu persetujuan</p>
      <div className="row">
        <form className="card grow" onSubmit={submit}>
          <div className="lbl">Detail Peminjaman</div>
          <label>Ruangan</label>
          <input readOnly value={room ? `${room.code} - ${room.building}, ${room.capacity} orang` : '...'} />
          <label>Tanggal</label>
          <input type="date" value={form.date} onChange={set('date')} required />
          <div className="grid2">
            <div>
              <label>Waktu Mulai</label>
              <input type="time" value={form.start_time} onChange={set('start_time')} required />
            </div>
            <div>
              <label>Waktu Selesai</label>
              <input type="time" value={form.end_time} onChange={set('end_time')} required />
            </div>
          </div>
          <Message error={error} info={info} />
          <label>Keperluan</label>
          <textarea rows={3} value={form.purpose} onChange={set('purpose')} minLength={3} required />
          <div className="actions">
            <button className="btn">Kirim Permohonan</button>
            <button type="button" className="btn ghost" onClick={() => navigate('/rooms')}>
              Batal
            </button>
          </div>
        </form>

        <aside className="card side wide">
          <div className="lbl">Jadwal {room?.code} - {form.date}</div>
          {schedule.length === 0 && <p className="hint">Belum ada peminjaman pada tanggal ini.</p>}
          {schedule.map((b) => (
            <div className="slot" key={b.id}>
              <span className="time">
                {b.start_time}-{b.end_time}
              </span>
              <span className="grow">{b.purpose}</span>
              <StatusTag value={b.status} />
            </div>
          ))}
          <p className="hint">
            Irisan waktu dengan peminjaman berstatus <b>approved</b> otomatis ditolak backend.
          </p>
        </aside>
      </div>
    </main>
  )
}
