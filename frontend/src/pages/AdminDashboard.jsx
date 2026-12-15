import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api/client.js'
import { IconX } from '../components/Icons.jsx'
import Message from '../components/Message.jsx'
import StatusTag from '../components/StatusTag.jsx'

const EMPTY_HISTORY_FILTERS = { status: '', date: '', room_id: '' }

export default function AdminDashboard() {
  const [tab, setTab] = useState('pending')
  const [stats, setStats] = useState(null)
  const [queue, setQueue] = useState([])
  const [history, setHistory] = useState([])
  const [rooms, setRooms] = useState([])
  const [historyFilters, setHistoryFilters] = useState(EMPTY_HISTORY_FILTERS)
  const [loading, setLoading] = useState(true)
  const [approvingId, setApprovingId] = useState(null)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const [rejecting, setRejecting] = useState(null)
  const [reason, setReason] = useState('')
  const [submittingReject, setSubmittingReject] = useState(false)
  const reasonRef = useRef(null)
  const openerRef = useRef(null)

  const loadSummaryAndQueue = useCallback(async () => {
    setLoading(true)
    try {
      const [s, q] = await Promise.all([api.summary(), api.listBookings({ status: 'pending' })])
      setStats(s)
      setQueue(q)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  const loadHistory = useCallback(async (filters = historyFilters) => {
    setLoading(true)
    try {
      setHistory(await api.listBookings(filters))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [historyFilters])

  useEffect(() => {
    loadSummaryAndQueue()
    api.listRooms().then(setRooms).catch(() => {})
  }, [loadSummaryAndQueue])

  useEffect(() => {
    if (tab === 'all') {
      loadHistory(historyFilters)
    }
  }, [tab, historyFilters, loadHistory])

  useEffect(() => {
    if (!rejecting) return undefined
    reasonRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') closeRejectModal()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [rejecting])

  const openRejectModal = (booking, triggerEl) => {
    openerRef.current = triggerEl || null
    setRejecting(booking)
    setReason('')
  }

  const closeRejectModal = () => {
    setRejecting(null)
    setReason('')
    openerRef.current?.focus()
  }

  const approve = async (id) => {
    setError('')
    setInfo('')
    setApprovingId(id)
    try {
      await api.decide(id, 'approved')
      setInfo(`Permohonan #BK-${String(id).padStart(3, '0')} disetujui.`)
      await loadSummaryAndQueue()
      if (tab === 'all') await loadHistory(historyFilters)
    } catch (err) {
      setError(err.message)
    } finally {
      setApprovingId(null)
    }
  }

  const submitReject = async (e) => {
    e.preventDefault()
    if (!rejecting) return
    setError('')
    setInfo('')
    setSubmittingReject(true)
    try {
      const targetId = rejecting.id
      await api.decide(targetId, 'rejected', reason.trim() || undefined)
      setRejecting(null)
      setReason('')
      setInfo(`Permohonan #BK-${String(targetId).padStart(3, '0')} ditolak.`)
      await loadSummaryAndQueue()
      if (tab === 'all') await loadHistory(historyFilters)
      openerRef.current?.focus()
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmittingReject(false)
    }
  }

  const rows = tab === 'pending' ? queue : history

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1>Dashboard Admin</h1>
          <p className="lead">
            Ringkasan operasional dan verifikasi permohonan peminjaman ruangan
          </p>
        </div>
      </div>

      <Message error={error} info={info} />

      <div className="stats cols4">
        <div className="card stat">
          <div className="k">Permohonan Pending</div>
          <div className="v">{stats?.pending_requests ?? '-'}</div>
        </div>
        <div className="card stat green">
          <div className="k">Disetujui Hari Ini</div>
          <div className="v">{stats?.approved_today ?? '-'}</div>
        </div>
        <div className="card stat blue">
          <div className="k">Ruangan Maintenance</div>
          <div className="v">{stats?.rooms_maintenance ?? '-'}</div>
          <div className="muted">dari {stats?.total_rooms ?? '-'} ruangan</div>
        </div>
        <div className="card stat slate">
          <div className="k">Total Pengguna</div>
          <div className="v">{stats?.total_users ?? '-'}</div>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Tampilan peminjaman admin">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'pending'}
          aria-label={`Antrean Pending (${queue.length} permohonan menunggu)`}
          className={`tab-btn ${tab === 'pending' ? 'active' : ''}`}
          onClick={() => setTab('pending')}
        >
          <span>Antrean Pending</span>
          <span className="tab-count" aria-hidden="true">{queue.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'all'}
          aria-label={
            tab === 'all'
              ? `Semua Peminjaman (${history.length} data ditampilkan)`
              : 'Semua Peminjaman'
          }
          className={`tab-btn ${tab === 'all' ? 'active' : ''}`}
          onClick={() => setTab('all')}
        >
          <span>Semua Peminjaman</span>
          {tab === 'all' && (
            <span className="tab-count" aria-hidden="true">{history.length}</span>
          )}
        </button>
      </div>
      <div className="muted" role="status" aria-live="polite" style={{ marginBottom: 10 }}>
        {tab === 'pending'
          ? `Menampilkan ${queue.length} permohonan berstatus pending.`
          : `Menampilkan ${history.length} riwayat peminjaman.`}
      </div>

      {tab === 'all' && (
        <div className="card filter-bar">
          <div className="field">
            <label htmlFor="adm-filter-status">Status</label>
            <select
              id="adm-filter-status"
              value={historyFilters.status}
              onChange={(e) =>
                setHistoryFilters((prev) => ({ ...prev, status: e.target.value }))
              }
            >
              <option value="">Semua Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="adm-filter-date">Tanggal</label>
            <input
              id="adm-filter-date"
              type="date"
              value={historyFilters.date}
              onChange={(e) =>
                setHistoryFilters((prev) => ({ ...prev, date: e.target.value }))
              }
            />
          </div>
          <div className="field">
            <label htmlFor="adm-filter-room">Ruangan</label>
            <select
              id="adm-filter-room"
              value={historyFilters.room_id}
              onChange={(e) =>
                setHistoryFilters((prev) => ({ ...prev, room_id: e.target.value }))
              }
            >
              <option value="">Semua Ruangan</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code} — {r.building}
                </option>
              ))}
            </select>
          </div>
          <div>
            <button
              type="button"
              className="btn ghost"
              onClick={() => setHistoryFilters(EMPTY_HISTORY_FILTERS)}
            >
              Reset Filter
            </button>
          </div>
        </div>
      )}

      <div className="card flush">
        {loading ? (
          <div className="loading-state" role="status" aria-live="polite">
            Memuat data peminjaman...
          </div>
        ) : (
          <div className="table-scroll">
            <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Pemohon</th>
                <th>Ruangan</th>
                <th>Jadwal</th>
                <th>Keperluan & Catatan</th>
                {tab === 'all' && <th>Status</th>}
                <th>Keputusan</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id}>
                  <td className="mono nowrap">#BK-{String(b.id).padStart(3, '0')}</td>
                  <td>
                    <b>{b.user_name || '-'}</b>
                    <div className="user-meta">
                      {b.user_role && (
                        <span className={`role-pill ${b.user_role}`}>{b.user_role}</span>
                      )}
                      {b.user_faculty && <span className="muted">{b.user_faculty}</span>}
                    </div>
                  </td>
                  <td className="mono nowrap">{b.room_code || '-'}</td>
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
                  {tab === 'all' && (
                    <td>
                      <StatusTag value={b.status} />
                    </td>
                  )}
                    <td className="nowrap">
                      {b.status === 'pending' ? (
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn success sm"
                            disabled={approvingId === b.id}
                            onClick={() => approve(b.id)}
                          >
                            {approvingId === b.id ? 'Memproses...' : 'Setujui'}
                          </button>
                          <button
                            type="button"
                            className="btn danger sm"
                            disabled={approvingId === b.id}
                            onClick={(e) => openRejectModal(b, e.currentTarget)}
                          >
                            Tolak
                          </button>
                        </div>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={tab === 'all' ? 7 : 6} className="muted center">
                    {tab === 'pending'
                      ? 'Tidak ada permohonan menunggu.'
                      : 'Tidak ada data peminjaman yang sesuai filter.'}
                  </td>
                </tr>
              )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {rejecting && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeRejectModal()
          }}
        >
          <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="reject-title">
            <div className="modal-head">
              <h2 id="reject-title">
                Tolak Permohonan <span className="mono">#BK-{String(rejecting.id).padStart(3, '0')}</span>
              </h2>
              <button
                type="button"
                className="icon-btn"
                aria-label="Tutup dialog"
                onClick={closeRejectModal}
              >
                <IconX size={16} />
              </button>
            </div>
            <form onSubmit={submitReject}>
              <p className="muted">
                Pemohon: <b>{rejecting.user_name}</b> • Ruangan:{' '}
                <span className="mono">{rejecting.room_code}</span> ({rejecting.date},{' '}
                {rejecting.start_time}–{rejecting.end_time})
              </p>
              <label htmlFor="reject-reason">Alasan Penolakan (Opsional)</label>
              <textarea
                id="reject-reason"
                ref={reasonRef}
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Contoh: Ruangan dipakai kegiatan fakultas"
              />
              <div className="actions">
                <button type="submit" className="btn danger" disabled={submittingReject}>
                  {submittingReject ? 'Menyimpan...' : 'Konfirmasi Tolak'}
                </button>
                <button
                  type="button"
                  className="btn ghost"
                  onClick={closeRejectModal}
                  disabled={submittingReject}
                >
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}
