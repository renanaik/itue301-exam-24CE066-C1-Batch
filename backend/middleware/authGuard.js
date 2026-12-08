import jwt from 'jsonwebtoken'
import { roles } from '../models.js'

export default function authGuard(secret) {
  return (req, res, next) => {
    const match = /^Bearer (\S+)$/i.exec(req.get('authorization') || '')
    try {
      const { id, role } = jwt.verify(match?.[1], secret, { algorithms: ['HS256'] })
      if (!/^[a-f\d]{24}$/i.test(id) || !roles.includes(role)) throw new Error('Invalid claims')
      req.user = { id, role }
    } catch {
      return res.status(401).json({ success: false, message: 'Sign in with a valid session.' })
    }
    next()
  }
}
