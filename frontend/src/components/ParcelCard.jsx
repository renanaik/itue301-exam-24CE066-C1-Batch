export default function ParcelCard({
  trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel, cancelling,
}) {
  return (
    <article className="parcel">
      <h2>{trackingId}</h2>
      {serviceType === 'express' && <span className="express">EXPRESS</span>}
      <dl>
        <dt>Destination</dt><dd>{destinationCity}</dd>
        <dt>Weight</dt><dd>{weightKg} kg</dd>
        <dt>Service</dt><dd>{serviceType}</dd>
        <dt>Status</dt><dd className="parcel-status" data-status={status}>{status.replaceAll('-', ' ')}</dd>
        <dt>Charge</dt><dd>₹{charge}</dd>
      </dl>
      {status === 'booked' && onCancel && (
        <button onClick={() => onCancel(trackingId)} disabled={cancelling}>
          {cancelling ? 'Cancelling…' : 'Cancel'}
        </button>
      )}
    </article>
  )
}
