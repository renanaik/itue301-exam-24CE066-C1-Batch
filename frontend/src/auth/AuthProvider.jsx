import { useCallback, useState } from 'react'
import { AuthContext } from './AuthContext'
import { api } from '../services/api'

const storageKey = 'swiftparcel.session'

function validateSession(data) {
  if (typeof data?.token !== 'string' || !data.token.trim() ||
      !['customer', 'agent'].includes(data.role) ||
      (data.role === 'customer' && !data.customer)) {
    throw new Error('The API did not return a valid session.')
  }
  return { token: data.token, role: data.role, customer: data.customer ?? null }
}

export default function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    try {
      return validateSession(JSON.parse(sessionStorage.getItem(storageKey)))
    } catch {
      return null
    }
  })

  async function login(credentials) {
    const next = validateSession(await api.login(credentials))
    sessionStorage.setItem(storageKey, JSON.stringify(next))
    setSession(next)
  }

  const logout = useCallback(() => {
    sessionStorage.removeItem(storageKey)
    setSession(null)
  }, [])

  const authenticated = useCallback(async (operation, ...args) => {
    try {
      return await operation(session.token, ...args)
    } catch (error) {
      if (error.status === 401 && !args.some((arg) => arg?.aborted)) logout()
      throw error
    }
  }, [session, logout])

  return (
    <AuthContext.Provider value={{
      customer: session?.customer, token: session?.token, role: session?.role,
      login, logout, authenticated,
    }}>
      {children}
    </AuthContext.Provider>
  )
}
