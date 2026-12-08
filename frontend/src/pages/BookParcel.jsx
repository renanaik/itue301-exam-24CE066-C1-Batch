import { useState } from 'react'
import { ArrowRight, Check, ChevronDown, CircleCheck, Info, LoaderCircle, MapPin, Package, Scale, Truck, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { money } from '../utils/shipments'
import { useToast } from '../components/ToastContext'
import { ErrorMessage, PageHeading } from '../components/ui'
import { useHubs } from '../hooks/useShipments'
import { api } from '../services/api'

export default function BookParcel() {
  const { authenticated } = useAuth()
  const notify = useToast()
  const { items, error: hubError } = useHubs()
  const hubs = items?.filter((hub) => hub.isOperational)
  const [originHubId, setOriginHubId] = useState('')
  const [destinationCity, setDestinationCity] = useState('')
  const [weightKg, setWeightKg] = useState('')
  const [serviceType, setServiceType] = useState('standard')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [booking, setBooking] = useState(null)
  const charge = Math.round((50 + 20 * Number(weightKg || 0)) * (serviceType === 'express' ? 1.5 : 1))
  const canBook = !pending && Boolean(hubs?.length)

  async function submit(event) {
    event.preventDefault()
    setBooking(null)
    setError('')
    if (!destinationCity.trim()) {
      setError('Enter a destination city.')
      return
    }
    setPending(true)
    try {
      const result = await authenticated(api.bookParcel, {
        originHubId, destinationCity: destinationCity.trim(), weightKg: Number(weightKg), serviceType,
      })
      setBooking(result)
      notify('Parcel booked successfully.')
      setDestinationCity('')
      setWeightKg('')
      setServiceType('standard')
    } catch (error) {
      setError(error.message)
      notify(error.message, 'error')
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <PageHeading title="Book a parcel" description="Enter your shipment details and choose a delivery service." />
      {booking && <div className="booking-confirmation">
        <CircleCheck size={23} /><div><strong>Parcel booked</strong><p>{booking.trackingId} · {money(booking.charge)}</p></div>
        <Link to="/my-parcels" className="button button-secondary">View shipments<ArrowRight size={16} /></Link>
      </div>}
      <form onSubmit={submit} className="booking-layout">
        <fieldset className="booking-fields" disabled={!canBook}>
          <section className="panel form-panel">
            <div className="form-section-heading"><span className="section-icon"><MapPin size={20} /></span><div><h2>Route details</h2><p>Where is your parcel going?</p></div></div>
            <div className="field-grid">
              <label className="field">Origin hub
                <span className="field-control select-control"><select value={originHubId} onChange={(event) => setOriginHubId(event.target.value)} required>
                  <option value="">{!items && !hubError ? 'Loading hubs…' : 'Select an origin hub'}</option>
                  {hubs?.map((hub) => <option key={hub._id} value={hub._id}>{hub.name}</option>)}
                </select><ChevronDown size={16} /></span>
              </label>
              <label className="field">Destination city
                <span className="field-control"><input placeholder="e.g. Ahmedabad" value={destinationCity} onChange={(event) => setDestinationCity(event.target.value)} required /></span>
              </label>
            </div>
            {hubError && <ErrorMessage>{hubError}</ErrorMessage>}
            {hubs?.length === 0 && <ErrorMessage>There are no operational hubs available.</ErrorMessage>}
          </section>
          <section className="panel form-panel">
            <div className="form-section-heading"><span className="section-icon"><Package size={20} /></span><div><h2>Parcel details</h2><p>Set the weight and choose a delivery option.</p></div></div>
            <label className="field weight-field">Parcel weight
              <span className="field-control"><Scale size={17} /><input type="number" placeholder="0.0" min="0.1" max="30" step="any"
                value={weightKg} onChange={(event) => setWeightKg(event.target.value)} required /><span className="field-unit">kg</span></span>
              <small>Between 0.1 and 30 kg</small>
            </label>
            <fieldset className="service-field"><legend>Delivery service</legend>
              <div className="service-grid">
                {[['standard', 'Standard', 'Regular delivery', Truck], ['express', 'Express', 'Priority handling', Zap]].map(([value, label, note, Icon]) => (
                  <label className={`service-card${serviceType === value ? ' service-selected' : ''}`} key={value}>
                    <input type="radio" name="serviceType" value={value} checked={serviceType === value} onChange={() => setServiceType(value)} />
                    <span className={`service-icon ${value}`}><Icon size={20} /></span>
                    <strong>{label}</strong><span>{note}</span>
                    {serviceType === value && <Check size={16} className="service-check" />}
                  </label>
                ))}
              </div>
            </fieldset>
          </section>
        </fieldset>
        <aside className="panel booking-summary">
          <div className="summary-title"><span className="section-icon"><Package size={20} /></span><h2>Booking summary</h2></div>
          <dl>
            <div><dt>Base fare</dt><dd>{money(50)}</dd></div>
            <div><dt>Weight charge</dt><dd>{money(20 * Number(weightKg || 0))}</dd></div>
            <div><dt>Service multiplier</dt><dd>{serviceType === 'express' ? '1.5×' : '1×'}</dd></div>
          </dl>
          <div className="summary-total"><span>Estimated total</span><output aria-live="polite">{money(charge)}</output></div>
          <p className="summary-note"><Info size={16} />The final charge is confirmed at booking.</p>
          {error && <ErrorMessage>{error}</ErrorMessage>}
          <button className="button button-primary" disabled={!canBook}>
            {pending ? <><LoaderCircle size={17} className="spin" />Booking…</> : <>Confirm booking<ArrowRight size={17} /></>}
          </button>
        </aside>
      </form>
    </>
  )
}
