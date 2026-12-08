import { useState } from 'react'
import { ArrowRight, Building2, LoaderCircle, Warehouse } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { statuses } from '../utils/shipments'
import { ShipmentList } from '../components/ShipmentList'
import ShipmentMetrics from '../components/ShipmentMetrics'
import { useToast } from '../components/ToastContext'
import { EmptyState, ErrorMessage, Loading, PageHeading } from '../components/ui'
import { useHubs, useShipments } from '../hooks/useShipments'
import { api } from '../services/api'

const nextStatus = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
}

export default function AgentPanel() {
  const { authenticated } = useAuth()
  const notify = useToast()
  const shipments = useShipments()
  const hubs = useHubs()
  const [pending, setPending] = useState('')

  async function update(collection, operation, message, id, ...args) {
    setPending(id)
    try {
      const updated = await authenticated(operation, id, ...args)
      collection.setItems((current) => current.map((item) => item._id === updated._id ? { ...item, ...updated } : item))
      notify(message)
    } catch (error) {
      notify(error.message, 'error')
    } finally {
      setPending('')
    }
  }

  function renderAction(parcel) {
    const status = nextStatus[parcel.status]
    if (!status) return <span className="muted">—</span>
    return (
      <button className="button button-secondary progress-button" disabled={Boolean(pending)}
        onClick={() => update(shipments, api.updateStatus, 'Shipment status updated.', parcel._id, status)}>
        {pending === parcel._id ? <LoaderCircle size={15} className="spin" /> : <ArrowRight size={15} />}
        {status === 'delivered' ? 'Mark delivered' : `Move to ${statuses[status].label.toLowerCase()}`}
      </button>
    )
  }

  return (
    <>
      <PageHeading title="Operations dashboard" description="Manage shipment progress and keep your hub network up to date." />
      <ShipmentMetrics items={shipments.items} error={shipments.error} />
      <section id="shipments" className="agent-section">
        <div className="section-heading"><h2>Shipments</h2><p>Find a parcel and move it to the next stage.</p></div>
        <ShipmentList items={shipments.items} error={shipments.error} renderAction={renderAction} />
      </section>
      <section id="hubs" className="agent-section">
        <div className="section-heading"><h2>Hub management</h2><p>Control which hubs are available for new bookings.</p></div>
        {hubs.error ? <ErrorMessage>{hubs.error}</ErrorMessage>
          : !hubs.items ? <div className="panel"><Loading label="Loading hubs…" /></div>
          : hubs.items.length ? <div className="hub-grid">{hubs.items.map((hub) => (
            <article className="panel hub-card" key={hub._id}>
              <div className="hub-top"><span className="section-icon"><Warehouse size={21} /></span>
                <span className="hub-state" data-open={hub.isOperational}>{hub.isOperational ? 'Operational' : 'Closed'}</span>
              </div>
              <h3>{hub.name}</h3><p>{hub.city} · {hub.pincode}</p>
              <button className="button button-secondary" disabled={Boolean(pending)}
                onClick={() => update(hubs, api.toggleHub, 'Hub availability updated.', hub._id)}
                aria-label={`${hub.isOperational ? 'Close' : 'Open'} ${hub.name}`}>
                {pending === hub._id && <LoaderCircle size={15} className="spin" />}{hub.isOperational ? 'Close hub' : 'Open hub'}
              </button>
            </article>
          ))}</div> : <div className="panel"><EmptyState icon={Building2} title="No hubs available" text="Hubs will appear here when they are added to the network." /></div>}
      </section>
    </>
  )
}
