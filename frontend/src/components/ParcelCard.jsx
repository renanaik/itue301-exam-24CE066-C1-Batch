import { Package, X, Zap } from 'lucide-react'
import { dateFormatter, money, statuses } from '../utils/shipments'

export function StatusBadge({ status }) {
  const { label, Icon } = statuses[status] || { label: status, Icon: Package }
  return <span className="status-badge" data-status={status}><Icon size={13} aria-hidden="true" />{label}</span>
}

export default function ParcelCard({
  trackingId, destinationCity, weightKg, serviceType, status, charge, createdAt, onCancel, pending, locked, action, compact,
}) {
  return (
    <tr>
      <td data-label="Tracking ID"><div className="tracking"><span className="tracking-icon"><Package size={17} /></span><span>{trackingId}</span></div></td>
      <td data-label="Destination">{destinationCity}</td>
      {!compact && <td data-label="Weight">{weightKg} kg</td>}
      <td data-label="Service">
        {serviceType === 'express' ? <span className="express-tag"><Zap size={12} />Express</span> : 'Standard'}
      </td>
      <td data-label="Status"><StatusBadge status={status} /></td>
      {!compact && <td data-label="Charge"><strong>{money(charge)}</strong></td>}
      <td data-label="Booked on">{createdAt ? dateFormatter.format(new Date(createdAt)) : '—'}</td>
      {!compact && <td data-label="Action" className="row-action">
        {status === 'booked' && onCancel && <button className="button button-danger" disabled={locked} onClick={() => onCancel(trackingId)} aria-label={`Cancel ${trackingId}`}><X size={14} />{pending ? 'Cancelling…' : 'Cancel'}</button>}
        {action}
      </td>}
    </tr>
  )
}
