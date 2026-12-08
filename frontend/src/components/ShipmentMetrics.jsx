import { CircleCheck, Clock3, Package, Truck } from 'lucide-react'

export default function ShipmentMetrics({ items, error }) {
  const counts = {
    total: items?.length,
    transit: items?.filter(({ status }) => status === 'in-transit' || status === 'out-for-delivery').length,
    delivered: items?.filter(({ status }) => status === 'delivered').length,
    pending: items?.filter(({ status }) => status === 'booked').length,
  }
  const metrics = [
    ['total', 'Total shipments', 'All booked parcels', Package, 'blue'],
    ['transit', 'In transit', 'On the way', Truck, 'orange'],
    ['delivered', 'Delivered', 'Reached destination', CircleCheck, 'green'],
    ['pending', 'Pending', 'Awaiting dispatch', Clock3, 'violet'],
  ]
  return (
    <div className="metrics" aria-label="Shipment overview" aria-busy={!items && !error}>
      {metrics.map(([key, label, note, Icon, tint]) => (
        <article className="metric panel" key={key}>
          <div className="metric-top"><span>{label}</span><span className={`metric-icon tint-${tint}`}><Icon size={19} /></span></div>
          <strong>{counts[key] ?? '—'}</strong><p>{note}</p>
        </article>
      ))}
    </div>
  )
}
