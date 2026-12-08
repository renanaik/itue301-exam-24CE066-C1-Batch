import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import ParcelCard from '../components/ParcelCard'
import { api } from '../services/api'

const nextStatus = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
}

export default function AgentPanel() {
  const { authenticated } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([authenticated(api.listParcels, controller.signal), api.listHubs(controller.signal)])
      .then(([parcels, hubs]) => {
        if (!controller.signal.aborted) setData({ parcels, hubs })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message)
      })
    return () => controller.abort()
  }, [authenticated])

  async function update(collection, operation, ...args) {
    setPending(true)
    setError('')
    setSuccess('')
    try {
      const updated = await authenticated(operation, ...args)
      setData((current) => ({
        ...current,
        [collection]: current[collection].map((item) => item._id === updated._id ? updated : item),
      }))
      setSuccess(collection === 'parcels' ? 'Parcel status updated.' : 'Hub availability updated.')
    } catch (error) {
      setError(error.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <h1>Agent Panel</h1>
      {error && <p role="alert">{error}</p>}
      {success && <p role="status">{success}</p>}
      {!data && !error && <p role="status">Loading parcels and hubs…</p>}
      {data && <>
        <h2>Parcels</h2>
        {!data.parcels.length && <p>No parcels to manage.</p>}
        <div className="parcel-list">
          {data.parcels.map((parcel) => {
            const next = nextStatus[parcel.status]
            return (
              <div key={parcel._id}>
                <ParcelCard {...parcel} />
                {next && <button disabled={pending}
                  onClick={() => update('parcels', api.updateStatus, parcel._id, next)}>
                  Move to {next.replaceAll('-', ' ')}
                </button>}
              </div>
            )
          })}
        </div>
        <section className="agent-hubs">
          <h2>Hubs</h2>
          {!data.hubs.length && <p>No hubs available.</p>}
          {data.hubs.map((hub) => (
            <p key={hub._id}>
              {hub.name} · {hub.isOperational ? 'Operational' : 'Closed'}{' '}
              <button disabled={pending} onClick={() => update('hubs', api.toggleHub, hub._id)}>
                {hub.isOperational ? 'Close' : 'Open'} {hub.name}
              </button>
            </p>
          ))}
        </section>
      </>}
    </>
  )
}
