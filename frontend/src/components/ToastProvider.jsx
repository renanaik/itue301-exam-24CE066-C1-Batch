import { useCallback, useEffect, useRef, useState } from 'react'
import { CircleAlert, CircleCheck, X } from 'lucide-react'

import { useAuth } from '../auth/AuthContext'
import { ToastContext } from './ToastContext'

export function ToastProvider({ children }) {
  const { token } = useAuth()
  const [toast, setToast] = useState(null)
  const timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])
  const notify = useCallback((message, kind = 'success') => {
    clearTimeout(timer.current)
    setToast({ message, kind, token })
    timer.current = setTimeout(() => setToast(null), 6000)
  }, [token])
  const Icon = toast?.kind === 'error' ? CircleAlert : CircleCheck
  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {toast && toast.token === token && <div className={`toast toast-${toast.kind}`}>
          <Icon size={21} /><span>{toast.message}</span>
          <button className="icon-button" aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={17} /></button>
        </div>}
      </div>
    </ToastContext.Provider>
  )
}
