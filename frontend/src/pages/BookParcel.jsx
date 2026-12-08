import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { api } from '../services/api'

export default function BookParcel() {
  const { authenticated } = useAuth()
  const [hubs, setHubs] = useState(null)
  const [hubError, setHubError] = useState('')
  const [originHubId, setOriginHubId] = useState('')
  const [destinationCity, setDestinationCity] = useState('')
  const [weightKg, setWeightKg] = useState('')
  const [serviceType, setServiceType] = useState('standard')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const charge = Math.round((50 + 20 * Number(weightKg || 0)) * (serviceType === 'express' ? 1.5 : 1))

  useEffect(() => {
    const controller = new AbortController()
    api.listHubs(controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setHubs(items.filter((hub) => hub.isOperational))
      })
      .catch((error) => {
        if (!controller.signal.aborted) setHubError(error.message)
      })
    return () => controller.abort()
  }, [])

  async function submit(event) {
    event.preventDefault()
    setSuccess('')
    setError('')
    setPending(true)
    try {
      const result = await authenticated(api.bookParcel, {
        originHubId, destinationCity: destinationCity.trim(), weightKg: Number(weightKg), serviceType,
      })
      setSuccess(`Parcel booked. Tracking ID ${result.trackingId}. Charge ₹${result.charge}.`)
      setDestinationCity('')
      setWeightKg('')
      setServiceType('standard')
    } catch (error) {
      setError(error.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <h1>Book Parcel</h1>
      {!hubs && !hubError && <p role="status">Loading hubs…</p>}
      {hubError && <p role="alert">{hubError}</p>}
      {hubs?.length === 0 && <p>No operational hubs are available.</p>}
      <form onSubmit={submit}>
        <fieldset disabled={pending || !hubs?.length}>
          <label>Origin hub
            <select value={originHubId} onChange={(event) => setOriginHubId(event.target.value)} required>
              <option value="">Select a hub</option>
              {hubs?.map((hub) => <option key={hub._id} value={hub._id}>{hub.name}</option>)}
            </select>
          </label>
          <label>Destination city
            <input value={destinationCity} onChange={(event) => setDestinationCity(event.target.value)} required />
          </label>
          <label>Weight (kg)
            <input type="number" min="0.1" max="30" step="any" value={weightKg}
              onChange={(event) => setWeightKg(event.target.value)} required />
          </label>
          <label>Service
            <select value={serviceType} onChange={(event) => setServiceType(event.target.value)}>
              <option value="standard">Standard</option>
              <option value="express">Express</option>
            </select>
          </label>
          <p>Estimated charge <output>₹{charge}</output></p>
          <button>{pending ? 'Booking…' : 'Book parcel'}</button>
        </fieldset>
        {error && <p role="alert">{error}</p>}
        {success && <p role="status">{success}</p>}
      </form>
    </>
  )
}
