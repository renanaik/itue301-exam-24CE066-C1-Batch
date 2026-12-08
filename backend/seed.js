import bcrypt from 'bcrypt'
import mongoose from 'mongoose'
import { Customer, Hub } from './models.js'

const { MONGO_URI, MONGODB_URI = MONGO_URI, DEMO_CUSTOMER_PASSWORD, DEMO_AGENT_PASSWORD } = process.env
if (!MONGODB_URI) throw new Error('Set MONGODB_URI before seeding hubs.')

await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
try {
  await Promise.all([Customer.init(), Hub.init()])
  for (const hub of [
    { name: 'Anand Hub', city: 'Anand', pincode: '388001', isOperational: true },
    { name: 'Ahmedabad Hub', city: 'Ahmedabad', pincode: '380001', isOperational: true },
    { name: 'Vadodara Hub', city: 'Vadodara', pincode: '390001', isOperational: false },
  ]) {
    await Hub.updateOne({ name: hub.name, pincode: hub.pincode }, { $setOnInsert: hub }, { upsert: true, runValidators: true })
  }
  for (const [name, role, password] of [
    ['Demo Customer', 'customer', DEMO_CUSTOMER_PASSWORD],
    ['Demo Agent', 'agent', DEMO_AGENT_PASSWORD],
  ]) {
    if (!password) continue
    if (Buffer.byteLength(password) > 72) throw new Error('Demo passwords must be at most 72 bytes.')
    const email = `${role}@swiftparcel.test`
    await Customer.updateOne({ email }, { $setOnInsert: {
      name, role, email, password: await bcrypt.hash(password, 12),
    } }, { upsert: true, runValidators: true })
  }
  console.info('Seed complete.')
} finally {
  await mongoose.disconnect()
}
