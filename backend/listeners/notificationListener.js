import { setTimeout } from 'node:timers/promises'
import parcelEvents from '../events/parcelEvents.js'

async function notify({ trackingId, status = 'booked' }) {
  console.info(`[NOTIFY] queued ${new Date().toISOString()} ${trackingId} ${status}`)
  await setTimeout(2000)
  console.info(`[NOTIFY] done ${new Date().toISOString()} ${trackingId} ${status}`)
}

parcelEvents.on('parcel-booked', notify)
parcelEvents.on('parcel-updated', notify)
