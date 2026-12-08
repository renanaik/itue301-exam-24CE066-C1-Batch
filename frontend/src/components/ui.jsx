import { AlertCircle, Inbox, LoaderCircle } from 'lucide-react'

export function PageHeading({ title, description, children }) {
  return <div className="page-heading"><div><h1>{title}</h1><p>{description}</p></div>{children}</div>
}

export function Loading({ label = 'Loading shipments…' }) {
  return <div className="data-message" role="status"><LoaderCircle className="spin" size={25} />{label}</div>
}

export function EmptyState({ title, text, children, icon: Icon = Inbox }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Icon size={25} /></span>
      <strong>{title}</strong><p>{text}</p>{children}
    </div>
  )
}

export function ErrorMessage({ children }) {
  return <div className="error-message" role="alert"><AlertCircle size={18} /><span>{children}</span></div>
}
