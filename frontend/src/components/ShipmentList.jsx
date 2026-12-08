import { useState } from 'react'
import { ChevronDown, Search } from 'lucide-react'
import ParcelCard from './ParcelCard'
import { statuses } from '../utils/shipments'
import { EmptyState, ErrorMessage, Loading } from './ui'

export function ShipmentTable({ items, compact = false, onCancel, pendingId, renderAction }) {
  return (
    <div className="table-wrap">
      <table className="shipments-table">
        <thead><tr>
          <th scope="col">Tracking ID</th><th scope="col">Destination</th>
          {!compact && <th scope="col">Weight</th>}<th scope="col">Service</th><th scope="col">Status</th>
          {!compact && <th scope="col">Charge</th>}<th scope="col">Booked on</th>
          {!compact && <th scope="col">Action</th>}
        </tr></thead>
        <tbody>{items.map((parcel) => (
          <ParcelCard key={parcel.trackingId} {...parcel} compact={compact} onCancel={onCancel}
            pending={pendingId === parcel.trackingId} locked={Boolean(pendingId)} action={renderAction?.(parcel)} />
        ))}</tbody>
      </table>
    </div>
  )
}

export function ShipmentList({ items, error, onCancel, pendingId, renderAction, emptyAction }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [service, setService] = useState('')
  const needle = query.trim().toLowerCase()
  const visible = items?.filter((parcel) => parcel.trackingId.toLowerCase().includes(needle)
    && (!status || parcel.status === status) && (!service || parcel.serviceType === service))

  return (
    <section className="panel shipment-panel" aria-label="Shipment list">
      <div className="filter-bar">
        <label className="field-control search-control"><Search size={18} aria-hidden="true" />
          <input aria-label="Search by tracking ID" placeholder="Search by tracking ID" type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <label className="field-control select-control">
          <select aria-label="Filter by status" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">All statuses</option>
            {Object.entries(statuses).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
          </select><ChevronDown size={15} aria-hidden="true" />
        </label>
        <label className="field-control select-control">
          <select aria-label="Filter by service" value={service} onChange={(event) => setService(event.target.value)}>
            <option value="">All services</option><option value="standard">Standard</option><option value="express">Express</option>
          </select><ChevronDown size={15} aria-hidden="true" />
        </label>
      </div>
      {error ? <ErrorMessage>{error}</ErrorMessage>
        : !items ? <Loading />
        : visible.length ? <ShipmentTable items={visible} onCancel={onCancel} pendingId={pendingId} renderAction={renderAction} />
        : items.length ? <EmptyState title="No matching shipments" text="Try another tracking ID or clear your filters.">
          <button className="button button-secondary" onClick={() => { setQuery(''); setStatus(''); setService('') }}>Clear filters</button>
        </EmptyState> : <EmptyState title="No shipments yet" text="Shipments will appear here once a parcel is booked.">{emptyAction}</EmptyState>}
      {visible && <div className="table-footer">{visible.length} of {items.length} {items.length === 1 ? 'shipment' : 'shipments'}</div>}
    </section>
  )
}
