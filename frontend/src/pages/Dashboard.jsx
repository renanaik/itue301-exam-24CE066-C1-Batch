import { ArrowRight, MapPin, Package, Plus, Truck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { ShipmentTable } from '../components/ShipmentList'
import ShipmentMetrics from '../components/ShipmentMetrics'
import { EmptyState, ErrorMessage, Loading, PageHeading } from '../components/ui'
import { useShipments } from '../hooks/useShipments'

export default function Dashboard() {
  const { customer } = useAuth()
  const { items, error } = useShipments()
  const firstName = customer?.name?.trim().split(/\s+/)[0]
  return (
    <>
      <PageHeading title={firstName ? `Welcome, ${firstName}` : 'Welcome to SwiftParcel'}
        description="Here’s what’s happening with your shipments." />
      <section className="dashboard-hero">
        <div className="hero-content">
          <h2>Ready to ship?</h2>
          <p>Book a parcel in minutes and follow its progress<br className="desktop-break" /> from pickup hub to destination.</p>
          <Link to="/book" className="button button-primary"><Plus size={18} />Book a parcel<ArrowRight size={17} /></Link>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="route-curve" />
          <span className="route-node route-node-start"><Package size={25} /></span>
          <span className="route-node route-node-truck"><Truck size={37} strokeWidth={1.65} /></span>
          <span className="route-node route-node-end"><MapPin size={24} /></span>
        </div>
      </section>
      <ShipmentMetrics items={items} error={error} />
      <section className="panel recent-panel">
        <div className="panel-heading">
          <div><h2>Recent shipments</h2><p>Your latest bookings and their current status.</p></div>
          <Link to="/my-parcels" className="button button-secondary">View all<ArrowRight size={16} /></Link>
        </div>
        {error ? <ErrorMessage>{error}</ErrorMessage>
          : !items ? <Loading />
          : items.length ? <ShipmentTable items={items.slice(0, 5)} compact />
          : <EmptyState icon={Package} title="No shipments yet" text="Your first booking will appear here once it’s confirmed.">
            <Link to="/book" className="button button-secondary"><Plus size={16} />Book your first parcel</Link>
          </EmptyState>}
      </section>
    </>
  )
}
