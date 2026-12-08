import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import ParcelCard from '../components/ParcelCard'
import { api } from '../services/api'

const statuses = [
  ['booked', 'Booked'],
  ['in-transit', 'In transit'],
  ['out-for-delivery', 'Out for delivery'],
  ['delivered', 'Delivered'],
  ['cancelled', 'Cancelled'],
]

export default function MyParcels() {
  const { authenticated } = useAuth()
  const [parcels, setParcels] = useState([])
  const [status, setStatus] = useState('')
  const [service, setService] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [cancelError, setCancelError] = useState('')
  const [success, setSuccess] = useState('')
  const [cancelling, setCancelling] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    authenticated(api.listParcels, controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setParcels(items)
      })
      .catch((error) => {
        if (!controller.signal.aborted) setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [authenticated])

  const visibleParcels = parcels.filter((parcel) =>
    (!status || parcel.status === status) && (!service || parcel.serviceType === service)
  )

  async function cancel(trackingId) {
    if (cancelling !== null) return
    setCancelling(trackingId)
    setCancelError('')
    setSuccess('')
    try {
      const updated = await authenticated(api.cancelParcel, trackingId)
      setParcels((items) => items.map((item) =>
        item.trackingId === trackingId ? { ...item, status: updated.status } : item
      ))
      setSuccess(`Parcel ${trackingId} cancelled.`)
    } catch (error) {
      setCancelError(error.message)
    } finally {
      setCancelling(null)
    }
  }

  return (
    <>
      <h1>My Parcels</h1>
      {loading && <p role="status">Loading parcels…</p>}
      {loadError && <p role="alert">{loadError}</p>}
      {!loading && !loadError && <>
        <div className="filters">
          <label>Status
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All statuses</option>
              {statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>Service
            <select value={service} onChange={(event) => setService(event.target.value)}>
              <option value="">All services</option>
              <option value="standard">Standard</option>
              <option value="express">Express</option>
            </select>
          </label>
        </div>
        {cancelError && <p role="alert">{cancelError}</p>}
        {success && <p role="status">{success}</p>}
        {visibleParcels.length === 0 && <p>{parcels.length ? 'No matching parcels.' : 'You have no parcels yet.'}</p>}
        <div className="parcel-list">
          {visibleParcels.map((parcel) => (
            <ParcelCard key={parcel.trackingId} {...parcel}
              cancelling={cancelling === parcel.trackingId} onCancel={cancel} />
          ))}
        </div>
      </>}
    </>
  )
}
