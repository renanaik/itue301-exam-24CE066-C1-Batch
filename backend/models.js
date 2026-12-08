import mongoose from 'mongoose'

export const roles = ['customer', 'agent', 'admin']
export const flow = ['booked', 'in-transit', 'out-for-delivery', 'delivered']
export const services = ['standard', 'express']

const customerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  password: { type: String, required: true, select: false },
  phone: String,
  role: { type: String, enum: roles, default: 'customer' },
}, { timestamps: true, collection: 'Customer' })

const hubSchema = new mongoose.Schema({
  name: { type: String, required: true },
  city: { type: String, required: true },
  pincode: { type: String, required: true, match: /^\d{6}$/ },
  isOperational: { type: Boolean, default: true },
}, { timestamps: true, collection: 'Hub' })

const parcelSchema = new mongoose.Schema({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  originHubId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hub', required: true },
  trackingId: { type: String, required: true, unique: true },
  destinationCity: { type: String, required: true, trim: true },
  weightKg: { type: Number, required: true, min: 0.1, max: 30 },
  serviceType: { type: String, enum: services, default: 'standard' },
  status: { type: String, enum: [...flow, 'cancelled'], default: 'booked' },
  charge: { type: Number, required: true, min: 0 },
}, { timestamps: true, collection: 'Parcel' })
parcelSchema.index({ customerId: 1, createdAt: -1 })

export const Customer = mongoose.model('Customer', customerSchema)
export const Hub = mongoose.model('Hub', hubSchema)
export const Parcel = mongoose.model('Parcel', parcelSchema)
