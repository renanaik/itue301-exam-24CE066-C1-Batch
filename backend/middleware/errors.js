export const fail = (status, message) => Object.assign(new Error(message), { status })

export function notFound(_req, _res, next) {
  next(fail(404, 'Endpoint not found.'))
}

export function handleError(error, _req, res, next) {
  if (res.headersSent) return next(error)
  if (error.name === 'ValidationError') {
    const errors = Object.values(error.errors).map(({ message }) => message)
    return res.status(400).json({ success: false, message: 'Validation failed.', errors })
  }
  if (error.code === 11000) {
    const message = error.keyPattern?.email ? 'Email is already registered.' : 'This record already exists.'
    return res.status(409).json({ success: false, message })
  }
  if (error.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid identifier.' })
  }
  const status = error.status || 500
  if (status >= 500) console.error(error)
  const message = status >= 500 ? 'Server error.' : error.type === 'entity.parse.failed' ? 'Invalid JSON.' : error.message
  res.status(status).json({ success: false, message })
}
