import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { ShipmentList } from '../components/ShipmentList'
import { useToast } from '../components/ToastContext'
import { PageHeading } from '../components/ui'
import { useShipments } from '../hooks/useShipments'
import { api } from '../services/api'

export default function MyParcels() {
  const { authenticated } = useAuth()
  const { items, setItems, error } = useShipments()
  const notify = useToast()
  const [cancelling, setCancelling] = useState(null)

  async function cancel(trackingId) {
    if (cancelling) return
    setCancelling(trackingId)
    try {
      const updated = await authenticated(api.cancelParcel, trackingId)
      setItems((current) => current.map((item) => item.trackingId === trackingId ? { ...item, status: updated.status } : item))
      notify('Shipment cancelled.')
    } catch (error) {
      notify(error.message, 'error')
    } finally {
      setCancelling(null)
    }
  }

  const newBooking = <Link to="/book" className="button button-primary"><Plus size={18} />Book a parcel</Link>
  return (
    <>
      <PageHeading title="My shipments" description="Track, search and manage all of your parcels.">{newBooking}</PageHeading>
      <ShipmentList items={items} error={error} onCancel={cancel} pendingId={cancelling} emptyAction={newBooking} />
    </>
  )
}
