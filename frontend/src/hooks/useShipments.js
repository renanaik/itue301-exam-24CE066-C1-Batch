import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { api } from '../services/api'

export function useShipments() {
  const { authenticated } = useAuth()
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    authenticated(api.listParcels, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setItems(data)
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message)
      })
    return () => controller.abort()
  }, [authenticated])
  return { items, setItems, error }
}

export function useHubs() {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    api.listHubs(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setItems(data)
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message)
      })
    return () => controller.abort()
  }, [])
  return { items, setItems, error }
}
