import { randomUUID } from 'node:crypto'
import bcrypt from 'bcrypt'
import cors from 'cors'
import express from 'express'
import jwt from 'jsonwebtoken'
import NodeCache from 'node-cache'
import { Customer, Hub, Parcel, flow } from './models.js'
import parcelEvents from './events/parcelEvents.js'
import authGuard from './middleware/authGuard.js'
import authorize from './middleware/authorize.js'
import { fail, handleError, notFound } from './middleware/errors.js'
import requestLogger from './middleware/requestLogger.js'
import validateParcel from './middleware/validateParcel.js'

export function createApp({ jwtSecret, frontendOrigin = 'http://localhost:5173' }) {
  if (!jwtSecret) throw new Error('Set JWT_SECRET before starting the API.')
  const app = express()
  const router = express.Router()
  const auth = authGuard(jwtSecret)
  const customerOnly = authorize('customer')
  const agentOnly = authorize('agent')
  const cache = new NodeCache({ stdTTL: 60, checkperiod: 0 })
  const hubsKey = 'hubs:all'
  let hubRevision = 0

  app.disable('x-powered-by')
  app.use(requestLogger)
  app.use(express.json({ limit: '16kb' }))
  app.use(cors({ origin: frontendOrigin, exposedHeaders: ['X-Cache'] }))
  app.use('/api/v1', (_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  app.use('/api/v1', router)
  app.use(notFound)
  app.use(handleError)

  router.post('/auth/register', async (req, res) => {
    const { name, email, password, phone } = req.body ?? {}
    if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !email.trim() ||
        typeof password !== 'string' || !password || Buffer.byteLength(password) > 72 ||
        (phone !== undefined && typeof phone !== 'string')) {
      throw fail(400, 'Enter a name, email and password (up to 72 bytes).')
    }
    const customer = await Customer.create({ name, email, phone, password: await bcrypt.hash(password, 12) })
    res.status(201).json({ id: customer.id, name: customer.name, email: customer.email, role: customer.role })
  })

  router.post('/auth/login', async (req, res) => {
    const { email, password } = req.body ?? {}
    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' ||
        !password || Buffer.byteLength(password) > 72) {
      throw fail(400, 'Enter your email and password.')
    }
    const customer = await Customer.findOne({ email: email.trim().toLowerCase() }).select('+password')
    if (!customer || !(await bcrypt.compare(password, customer.password))) {
      throw fail(401, 'Invalid email or password.')
    }
    const { id, name, role } = customer
    const token = jwt.sign({ id, role }, jwtSecret, { expiresIn: '1h', algorithm: 'HS256' })
    res.json({ token, role, customer: { id, name, email: customer.email } })
  })

  router.get('/hubs', async (_req, res) => {
    const cached = cache.get(hubsKey)
    if (cached) return res.set('X-Cache', 'HIT').json(cached)
    const revision = hubRevision
    const hubs = await Hub.find().sort({ name: 1 }).lean()
    if (revision === hubRevision) cache.set(hubsKey, JSON.parse(JSON.stringify(hubs)))
    res.set('X-Cache', 'MISS').json(hubs)
  })

  router.patch('/hubs/:id', auth, agentOnly, async (req, res) => {
    const hub = await Hub.findByIdAndUpdate(
      req.params.id, [{ $set: { isOperational: { $not: ['$isOperational'] } } }],
      { returnDocument: 'after', updatePipeline: true },
    )
    if (!hub) throw fail(404, 'Hub not found.')
    hubRevision++
    cache.del(hubsKey)
    res.json(hub)
  })

  router.post('/parcels', auth, customerOnly, validateParcel, async (req, res) => {
    const { originHubId, destinationCity, weightKg, serviceType = 'standard' } = req.body
    const hub = await Hub.exists({ _id: originHubId, isOperational: true })
    if (!hub) throw fail(400, 'Origin hub does not exist or is not operational.')
    const customer = await Customer.findById(req.user.id).select('email')
    if (!customer) throw fail(401, 'Customer account no longer exists.')
    const charge = Math.round((50 + 20 * weightKg) * (serviceType === 'express' ? 1.5 : 1))
    const parcel = await Parcel.create({
      customerId: req.user.id, originHubId, destinationCity, weightKg, serviceType, charge,
      trackingId: `SP-${randomUUID().toUpperCase()}`,
    })
    res.status(201).json(parcel)
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId, destinationCity: parcel.destinationCity, email: customer.email,
    })
  })

  router.get(['/parcels', '/parcels/my'], auth, authorize('customer', 'agent'), async (req, res) => {
    const filter = req.user.role === 'customer' ? { customerId: req.user.id } : {}
    res.json(await Parcel.find(filter).sort({ createdAt: -1 })
      .populate('originHubId', 'name city').lean())
  })

  router.patch('/parcels/:id/cancel', auth, customerOnly, async (req, res) => {
    const id = req.params.id
    const lookup = id.startsWith('SP-') ? { trackingId: id } : { _id: id }
    const existing = await Parcel.findOne(lookup).select('customerId')
    if (!existing) throw fail(404, 'Parcel not found.')
    if (String(existing.customerId) !== req.user.id) throw fail(403, 'Only the owner can cancel this parcel.')
    const parcel = await Parcel.findOneAndUpdate(
      { _id: existing._id, status: 'booked' }, { status: 'cancelled' },
      { returnDocument: 'after', runValidators: true },
    )
    if (!parcel) throw fail(400, 'Only booked parcels can be cancelled.')
    res.json(parcel)
    parcelEvents.emit('parcel-updated', { trackingId: parcel.trackingId, status: parcel.status })
  })

  router.patch('/parcels/:id/status', auth, agentOnly, async (req, res) => {
    const status = req.body?.status
    const index = flow.indexOf(status)
    if (index < 1) throw fail(400, 'Choose a valid next status.')
    const parcel = await Parcel.findOneAndUpdate(
      { _id: req.params.id, status: flow[index - 1] }, { status },
      { returnDocument: 'after', runValidators: true },
    )
    if (!parcel) {
      if (!(await Parcel.exists({ _id: req.params.id }))) throw fail(404, 'Parcel not found.')
      throw fail(400, 'Move the parcel forward by exactly one status.')
    }
    res.json(parcel)
    parcelEvents.emit('parcel-updated', { trackingId: parcel.trackingId, status: parcel.status })
  })

  return app
}
