import { loadEnvFile } from 'node:process'
import mongoose from 'mongoose'
import { createApp } from './app.js'
import { Customer, Hub, Parcel } from './models.js'
import './listeners/notificationListener.js'

try {
  loadEnvFile()
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}

const { MONGO_URI, MONGODB_URI = MONGO_URI, MONGODB_DB_NAME, JWT_SECRET, FRONTEND_ORIGIN, FRONTEND_URL = FRONTEND_ORIGIN, PORT = 3001 } = process.env
if (!MONGODB_URI) throw new Error('Set MONGODB_URI before starting the API.')
const app = createApp({ jwtSecret: JWT_SECRET, frontendOrigin: FRONTEND_URL })
await mongoose.connect(MONGODB_URI, { dbName: MONGODB_DB_NAME, serverSelectionTimeoutMS: 5000 })
await Promise.all([Customer.init(), Hub.init(), Parcel.init()])
const server = app.listen(Number(PORT), () => console.info(`SwiftParcel API listening on ${server.address().port}`))
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => server.close(() => mongoose.disconnect()))
}
