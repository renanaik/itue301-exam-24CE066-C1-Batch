import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { performance } from 'node:perf_hooks'
import { setTimeout as delay } from 'node:timers/promises'
import { test } from 'node:test'
import bcrypt from 'bcrypt'
import mongoose from 'mongoose'
import { Customer, Hub, Parcel } from '../models.js'

test('Mongoose model validation', async () => {
  await assert.rejects(new Customer({ name: 'Test', email: 'invalid', password: 'hash' }).validate(),
    { name: 'ValidationError' })
  await assert.rejects(new Hub({ name: 'Test', city: 'Anand', pincode: '12' }).validate(),
    { name: 'ValidationError' })
  await assert.rejects(new Parcel({ weightKg: 31, status: 'unknown' }).validate(), (error) => {
    for (const key of ['customerId', 'originHubId', 'trackingId', 'destinationCity', 'weightKg', 'status', 'charge']) {
      assert.ok(error.errors[key], `Expected validation error for ${key}`)
    }
    return true
  })
})

test('SwiftParcel over HTTP with MongoDB', { skip: !process.env.TEST_MONGODB_URI }, async (t) => {
  const dbName = `swiftparcel_test_${new mongoose.Types.ObjectId()}`
  const mongoUri = process.env.TEST_MONGODB_URI
  await mongoose.connect(mongoUri, { dbName, serverSelectionTimeoutMS: 5000 })
  t.after(async () => {
    try {
      await mongoose.connection.dropDatabase()
    } finally {
      await mongoose.disconnect()
    }
  })
  const password = 'integration-password'
  await Customer.create({
    name: 'Agent', email: 'agent@example.test', role: 'agent', password: await bcrypt.hash(password, 12),
  })
  const hub = await Hub.create({ name: 'Anand Hub', city: 'Anand', pincode: '388001' })
  const child = spawn(process.execPath, ['server.js'], {
    cwd: new URL('..', import.meta.url),
    env: { ...process.env, MONGODB_URI: mongoUri, MONGODB_DB_NAME: dbName, JWT_SECRET: 'integration-only-secret',
      PORT: '0', FRONTEND_URL: 'http://localhost:5173' },
  })
  let output = ''
  for (const stream of [child.stdout, child.stderr]) {
    stream.on('data', (chunk) => { output += chunk })
  }
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill()
      await once(child, 'exit')
    }
  })

  async function until(pattern, timeoutMs = 8000) {
    const end = performance.now() + timeoutMs
    while (performance.now() < end && child.exitCode === null) {
      const match = output.match(pattern)
      if (match) return match
      await delay(20)
    }
    assert.fail(`Timed out waiting for ${pattern}\n${output}`)
  }

  const [, port] = await until(/SwiftParcel API listening on (\d+)/)
  async function call(path, status, { method = 'GET', token, body } = {}) {
    const start = performance.now()
    const response = await fetch(`http://localhost:${port}/api/v1${path}`, {
      method,
      signal: AbortSignal.timeout(5000),
      headers: {
        Origin: 'http://localhost:5173',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body && { 'Content-Type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
    })
    const data = await response.json()
    const ms = performance.now() - start
    assert.equal(response.status, status, JSON.stringify(data))
    assert.equal(response.headers.get('access-control-allow-origin'), 'http://localhost:5173')
    return { data, ms, cache: response.headers.get('x-cache') }
  }

  const login = (email, expected = 200, secret = password) =>
    call('/auth/login', expected, { method: 'POST', body: { email, password: secret } })

  let owner, other, agent, booked, trip
  await t.test('registration, login, JWT and role authorization', async () => {
    await call('/unknown', 404)
    await call('/parcels', 401)
    await call('/parcels', 401, { token: 'invalid' })
    for (const email of ['owner@example.test', 'other@example.test']) {
      const body = { name: 'Customer', email, password, role: 'agent' }
      const result = await call('/auth/register', 201, { method: 'POST', body })
      assert.equal(result.data.role, 'customer')
      assert.equal(result.data.password, undefined)
      await call('/auth/register', 409, { method: 'POST', body })
    }
    const stored = await Customer.findOne({ email: 'owner@example.test' }).select('+password')
    assert.notEqual(stored.password, password)
    assert.ok(await bcrypt.compare(password, stored.password))
    await login('owner@example.test', 401, 'wrong')
    owner = (await login('owner@example.test')).data.token
    other = (await login('other@example.test')).data.token
    const session = (await login('agent@example.test')).data
    assert.equal(session.role, 'agent')
    agent = session.token
    await call('/parcels', 403, { method: 'POST', token: agent })
    await call(`/hubs/${hub.id}`, 403, { method: 'PATCH', token: owner })
  })

  await t.test('booking validation, server charge, ownership and status progression', async () => {
    const booking = { originHubId: hub.id, destinationCity: 'Surat', weightKg: 2.5, serviceType: 'express', charge: 1 }
    const book = (body, status = 201) => call('/parcels', status, { method: 'POST', token: owner, body })
    for (const bad of [{ weightKg: 0 }, { weightKg: 31 }, { weightKg: '2' }, { destinationCity: ' ' },
      { originHubId: 'invalid' }, { originHubId: new mongoose.Types.ObjectId().toString() }, { serviceType: 'invalid' }]) {
      await book({ ...booking, ...bad }, 400)
    }
    booked = (await book(booking)).data
    trip = (await book({ ...booking, serviceType: 'standard' })).data
    assert.equal(booked.charge, 150)
    assert.equal(trip.charge, 100)
    assert.notEqual(booked.trackingId, trip.trackingId)
    assert.equal(booked.status, 'booked')
    assert.equal((await Parcel.findById(booked._id)).charge, 150)
    assert.equal((await call('/parcels', 200, { token: owner })).data.length, 2)
    assert.equal((await call('/parcels', 200, { token: other })).data.length, 0)
    assert.equal((await call('/parcels', 200, { token: agent })).data.length, 2)
    const cancel = (parcel, token, status) =>
      call(`/parcels/${parcel.trackingId}/cancel`, status, { method: 'PATCH', token })
    await cancel(booked, other, 403)
    assert.equal((await cancel(booked, owner, 200)).data.status, 'cancelled')
    await cancel(booked, owner, 400)
    const advance = (parcel, status, code, token = agent) =>
      call(`/parcels/${parcel._id}/status`, code, { method: 'PATCH', token, body: { status } })
    await advance(booked, 'in-transit', 400)
    await advance(trip, 'delivered', 400)
    await advance(trip, 'in-transit', 403, owner)
    for (const status of ['in-transit', 'out-for-delivery', 'delivered']) {
      assert.equal((await advance(trip, status, 200)).data.status, status)
    }
    await cancel(trip, owner, 400)
    assert.doesNotMatch(output, new RegExp(`NOTIFY\\] done .* ${booked.trackingId} booked`))
    for (const [id, status] of [[booked.trackingId, 'booked'], [booked.trackingId, 'cancelled'], [trip.trackingId, 'delivered']]) {
      await until(new RegExp(`NOTIFY\\] done .* ${id} ${status}`))
    }
  })

  await t.test('hub cache HIT/MISS, invalidation and timings', async () => {
    const miss = []
    const hit = []
    for (let i = 0; i < 10; i++) {
      if (i) await call(`/hubs/${hub.id}`, 200, { method: 'PATCH', token: agent })
      const cold = await call('/hubs', 200)
      const warm = await call('/hubs', 200)
      assert.equal(cold.cache, 'MISS')
      assert.equal(warm.cache, 'HIT')
      assert.equal(cold.data[0].isOperational, i % 2 === 0)
      assert.deepEqual(warm.data, cold.data)
      miss.push(cold.ms)
      hit.push(warm.ms)
    }
    const stats = (values) => {
      const ordered = values.toSorted((a, b) => a - b)
      return {
        samples: values.length,
        medianMs: ((ordered[4] + ordered[5]) / 2).toFixed(3),
        minMs: ordered[0].toFixed(3),
        maxMs: ordered.at(-1).toFixed(3),
      }
    }
    console.table({ MISS: stats(miss), HIT: stats(hit) })
    await call('/parcels', 400, { method: 'POST', token: owner,
      body: { originHubId: hub.id, destinationCity: 'Surat', weightKg: 1 } })
    console.info(output.split('\n').filter((line) => line.startsWith('[NOTIFY]')).join('\n'))
  })
})
