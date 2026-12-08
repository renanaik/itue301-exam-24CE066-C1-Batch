import { Ban, CircleCheck, Clock3, MapPin, Truck } from 'lucide-react'

export const statuses = {
  booked: { label: 'Booked', Icon: Clock3 },
  'in-transit': { label: 'In transit', Icon: Truck },
  'out-for-delivery': { label: 'Out for delivery', Icon: MapPin },
  delivered: { label: 'Delivered', Icon: CircleCheck },
  cancelled: { label: 'Cancelled', Icon: Ban },
}

export const dateFormatter = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const moneyFormatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 })

export function money(value) {
  return moneyFormatter.format(value)
}
