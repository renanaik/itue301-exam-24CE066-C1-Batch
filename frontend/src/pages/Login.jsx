import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { api } from '../services/api'

export default function Login() {
  const { token, login } = useAuth()
  const [registering, setRegistering] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  if (token) return <Navigate to="/" replace />

  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const { name, email, password } = Object.fromEntries(new FormData(form))
    setPending(true)
    setError('')
    setSuccess('')
    try {
      if (registering) {
        await api.register({ name, email, password })
        form.reset()
        setRegistering(false)
        setSuccess('Account created. Log in to book a parcel.')
      } else {
        await login({ email: email.trim(), password })
      }
    } catch (error) {
      setError(error.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <h1>{registering ? 'Create customer account' : 'Log in'}</h1>
      <form onSubmit={submit}>
        <fieldset disabled={pending}>
          {registering && <label>Name <input name="name" autoComplete="name" required /></label>}
          <label>Email <input name="email" type="email" autoComplete="username" required /></label>
          <label>Password <input name="password" type="password"
            autoComplete={registering ? 'new-password' : 'current-password'} required /></label>
          <button>{pending ? 'Submitting…' : registering ? 'Register' : 'Log in'}</button>
          <button type="button" onClick={() => {
            setRegistering(!registering)
            setError('')
            setSuccess('')
          }}>{registering ? 'Back to login' : 'Create customer account'}</button>
        </fieldset>
        {error && <p role="alert">{error}</p>}
        {success && <p role="status">{success}</p>}
      </form>
    </>
  )
}
