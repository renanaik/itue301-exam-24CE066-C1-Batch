import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { Brand } from '../components/NavBar'
import { useToast } from '../components/ToastContext'
import { ErrorMessage } from '../components/ui'
import { api } from '../services/api'

export default function Login() {
  const { token, login } = useAuth()
  const notify = useToast()
  const [registering, setRegistering] = useState(false)
  const [visible, setVisible] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  if (token) return <Navigate to="/" replace />

  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const { name, email, password } = Object.fromEntries(new FormData(form))
    setError('')
    if (registering && !name.trim()) {
      setError('Enter your full name.')
      return
    }
    if (new TextEncoder().encode(password).length > 72) {
      setError('Use a password that is at most 72 bytes.')
      return
    }
    setPending(true)
    try {
      if (registering) {
        await api.register({ name: name.trim(), email: email.trim(), password })
        form.reset()
        setRegistering(false)
        setVisible(false)
        notify('Account created. You can sign in now.')
      } else {
        await login({ email: email.trim(), password })
      }
    } catch (error) {
      setError(error.message)
    } finally {
      setPending(false)
    }
  }

  function switchMode() {
    setRegistering(!registering)
    setError('')
    setVisible(false)
  }

  return (
    <main className="auth-layout">
      <section className="auth-story" aria-label="About SwiftParcel">
        <Brand />
        <div className="auth-story-body">
          <div className="auth-visual" role="img" aria-label="Courier van at a logistics hub" />
          <div className="auth-tagline"><span className="story-dash" /><h2>Delivery, in motion.</h2>
            <p>Book, manage and track every parcel from one workspace.</p></div>
        </div>
      </section>
      <section className="auth-workspace">
        <div className="auth-card">
          <h1>{registering ? 'Create your account' : 'Welcome back'}</h1>
          <p className="auth-intro">{registering ? 'Start booking and tracking your shipments.' : 'Sign in to manage your shipments.'}</p>
          <form onSubmit={submit} key={registering}>
            <fieldset disabled={pending} className="auth-fields">
              {registering && <label className="field">Full name
                <span className="field-control"><UserRound size={18} /><input name="name" placeholder="Your name" autoComplete="name" required /></span>
              </label>}
              <label className="field">Email address
                <span className="field-control"><Mail size={18} /><input name="email" type="email" placeholder="you@example.com" autoComplete="username" required /></span>
              </label>
              <div className="field">
                <label htmlFor="auth-password">Password</label>
                <span className="field-control"><LockKeyhole size={18} />
                  <input id="auth-password" name="password" type={visible ? 'text' : 'password'} placeholder="Enter your password"
                    autoComplete={registering ? 'new-password' : 'current-password'} required />
                  <button type="button" className="icon-button password-toggle" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>
                    {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </span>
              </div>
              {error && <ErrorMessage>{error}</ErrorMessage>}
              <button className="button button-primary auth-submit">
                {pending ? <><LoaderCircle size={18} className="spin" />{registering ? 'Creating account…' : 'Signing in…'}</>
                  : <>{registering ? 'Create account' : 'Sign in'}<ArrowRight size={17} /></>}
              </button>
            </fieldset>
          </form>
          <p className="auth-switch">{registering ? 'Already have an account?' : 'New to SwiftParcel?'}{' '}
            <button className="text-button" onClick={switchMode} disabled={pending}>{registering ? 'Sign in' : 'Create an account'}</button>
          </p>
        </div>
      </section>
    </main>
  )
}
