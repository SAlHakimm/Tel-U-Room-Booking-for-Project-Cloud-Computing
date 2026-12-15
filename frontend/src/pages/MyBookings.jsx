import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api/client.js'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import { IconEdit, IconX } from '../components/Icons.jsx'
import Message from '../components/Message.jsx'
import StatusTag from '../components/StatusTag.jsx'
import { getLocalToday } from '../utils/date.js'

export default function MyBookings({ user }) {
  const today = getLocalToday()
  const [rows, setRows] = useState([])
  const [rooms, setRooms] = useState([])
  const [filter, setFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const [editing, setEditing] = useState(null)
  const [editForm, setEditForm] = useState({
    room_id: '',
    date: '',
    start_time: '',
    end_time: '',
    purpose: '',
  })
  const [editError, setEditError] = useState('')
  const [saving, setSaving] = useState(false)
  const openerRef = useRef(null)
  const firstFieldRef = useRef(null)

  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelling, setCancelling] = useState(false)

  const load = useCallback(async () => {
    setError('')
    setLoading(true)
    try {
      setRows(await api.listBookings({ user_id: user.id, status: filter }))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [user.id, filter])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    api.listRooms().then(setRooms).catch(() => {})
  }, [])

  useEffect(() => {
    if (!editing) return undefined
    firstFieldRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape' && !saving) closeEdit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [editing, saving])

  const openEdit = (booking, triggerEl) => {
    openerRef.current = triggerEl || null
    setEditing(booking)
    setEditForm({
      room_id: String(booking.room_id),
      date: booking.date,
      start_time: booking.start_time,
      end_time: booking.end_time,
      purpose: booking.purpose,
    })
    setEditError('')
  }

  const closeEdit = () => {
    setEditing(null)
    setEditError('')
    openerRef.current?.focus()
  }

  const saveEdit = async (e) => {
    e.preventDefault()
    setEditError('')

    if (editForm.date < today) {
      setEditError('Tanggal peminjaman tidak boleh kurang dari hari ini.')
      return
    }
    if (editForm.start_time >= editForm.end_time) {
      setEditError('Waktu selesai harus lebih besar daripada waktu mulai.')
      return
    }

    setSaving(true)
    try {
      await api.updateBooking(editing.id, {
        user_id: user.id,
        room_id: Number(editForm.room_id),
        date: editForm.date,
        start_time: editForm.start_time,
        end_time: editForm.end_time,
        purpose: editForm.purpose.trim(),
      })
      setEditing(null)
      setInfo(`Peminjaman #BK-${String(editing.id).padStart(3, '0')} berhasil diperbarui.`)
      await load()
      openerRef.current?.focus()
    } catch (err) {
      setEditError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const confirmCancel = async () => {
    if (!cancelTarget) return
    setError('')
    setInfo('')
    setCancelling(true)
    try {
      const targetId = cancelTarget.id
      await api.cancelBooking(targetId)
      setCancelTarget(null)
      setInfo(`Peminjaman #BK-${String(targetId).padStart(3, '0')} telah dibatalkan.`)
      await load()
    } catch (err) {
      setError(err.message)
      setCancelTarget(null)
    } finally {
      setCancelling(false)
    }
  }

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1>Peminjaman Saya</h1>
          <p className="lead">
            Pantau status permohonan, ubah pengajuan pending, atau batalkan jadwal aktif
          </p>
        </div>
      </div>

      <Message error={error} info={info} />

      <div className="chips" role="tablist" aria-label="Filter status peminjaman">
        {['', 'pending', 'approved', 'rejected', 'cancelled'].map((s) => (
          <button
            key={s || 'all'}
            type="button"
            role="tab"
            aria-selected={filter === s}
            className={`chip ${filter === s ? 'on' : ''}`}
            onClick={() => setFilter(s)}
          >
            {s || 'Semua'}
          </button>
        ))}
      </div>

      <div className="card flush">
        {loading ? (
          <div className="loading-state" role="status" aria-live="polite">
            Memuat peminjaman...
          </div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Ruangan</th>
                  <th>Jadwal</th>
                  <th>Keperluan & Catatan</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((b) => {
                  const canEdit = b.status === 'pending'
                  const canCancel = b.status === 'pending' || b.status === 'approved'
                  return (
                    <tr key={b.id}>
                      <td className="mono nowrap">#BK-{String(b.id).padStart(3, '0')}</td>
                      <td>
                        <b className="mono">{b.room_code}</b>
                      </td>
                      <td className="nowrap">
                        <span className="mono">{b.date}</span>
                        <div className="muted mono">
                          {b.start_time} - {b.end_time}
                        </div>
                      </td>
                      <td>
                        <div>{b.purpose}</div>
                        {b.status === 'rejected' && b.rejection_reason && (
                          <div className="rejection-note">
                            <b>Alasan penolakan:</b> {b.rejection_reason}
                          </div>
                        )}
                      </td>
                      <td>
                        <StatusTag value={b.status} />
                      </td>
                      <td className="nowrap">
                        {canEdit || canCancel ? (
                          <div className="row-actions">
                            {canEdit && (
                              <button
                                type="button"
                                className="btn ghost sm"
                                onClick={(e) => openEdit(b, e.currentTarget)}
                              >
                                <IconEdit size={13} />
                                <span>Ubah</span>
                              </button>
                            )}
                            {canCancel && (
                              <button
                                type="button"
                                className="btn danger sm"
                                onClick={() => setCancelTarget(b)}
                              >
                                Batalkan
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="muted center">
                      Belum ada peminjaman.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) closeEdit()
          }}
        >
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-booking-title"
          >
            <div className="modal-head">
              <h2 id="edit-booking-title">
                Ubah Peminjaman <span className="mono">#BK-{String(editing.id).padStart(3, '0')}</span>
              </h2>
              <button
                type="button"
                className="icon-btn"
                aria-label="Tutup dialog"
                onClick={closeEdit}
                disabled={saving}
              >
                <IconX size={16} />
              </button>
            </div>

            <form onSubmit={saveEdit}>
              <Message error={editError} />

              <label htmlFor="edit-room">Ruangan</label>
              <select
                id="edit-room"
                ref={firstFieldRef}
                value={editForm.room_id}
                onChange={(e) => setEditForm((prev) => ({ ...prev, room_id: e.target.value }))}
                required
              >
                {rooms.map((r) => (
                  <option
                    key={r.id}
                    value={r.id}
                    disabled={r.status !== 'available' && r.id !== editing.room_id}
                  >
                    {r.code} — {r.building} ({r.capacity} orang)
                    {r.status !== 'available' ? ' [Maintenance]' : ''}
                  </option>
                ))}
              </select>

              <label htmlFor="edit-date">Tanggal</label>
              <input
                id="edit-date"
                type="date"
                min={today}
                value={editForm.date}
                onChange={(e) => setEditForm((prev) => ({ ...prev, date: e.target.value }))}
                required
              />

              <div className="grid2">
                <div>
                  <label htmlFor="edit-start">Waktu Mulai</label>
                  <input
                    id="edit-start"
                    type="time"
                    value={editForm.start_time}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, start_time: e.target.value }))
                    }
                    required
                  />
                </div>
                <div>
                  <label htmlFor="edit-end">Waktu Selesai</label>
                  <input
                    id="edit-end"
                    type="time"
                    value={editForm.end_time}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, end_time: e.target.value }))
                    }
                    required
                  />
                </div>
              </div>

              <label htmlFor="edit-purpose">Keperluan</label>
              <textarea
                id="edit-purpose"
                rows={3}
                minLength={3}
                value={editForm.purpose}
                onChange={(e) => setEditForm((prev) => ({ ...prev, purpose: e.target.value }))}
                required
              />

              <div className="actions">
                <button type="submit" className="btn" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
                <button type="button" className="btn ghost" onClick={closeEdit} disabled={saving}>
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Batalkan Peminjaman?"
        description={
          cancelTarget
            ? `Peminjaman #BK-${String(cancelTarget.id).padStart(3, '0')} untuk ruangan ${cancelTarget.room_code} pada ${cancelTarget.date} (${cancelTarget.start_time}–${cancelTarget.end_time}) akan diubah statusnya menjadi cancelled.`
            : ''
        }
        confirmLabel="Ya, Batalkan"
        cancelLabel="Kembali"
        busy={cancelling}
        onConfirm={confirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </main>
  )
}
