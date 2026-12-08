import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  ArrowUpRight, ChevronLeft, ChevronRight, LayoutDashboard, LogOut, Menu, Package, Plus,
  Truck, Warehouse, X,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'

const customerLinks = [
  { path: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { path: '/book', label: 'Book a Parcel', Icon: Plus },
  { path: '/my-parcels', label: 'My Shipments', Icon: Package },
]

const titles = {
  '/dashboard': 'Dashboard',
  '/book': 'Book a Parcel',
  '/my-parcels': 'My Shipments',
  '/agent': 'Operations',
}

export function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark"><Package aria-hidden="true" size={22} strokeWidth={2} /></span>
      <span>Swift<span className="brand-accent">Parcel</span></span>
    </span>
  )
}

export default function NavBar({ agent, onNavigate }) {
  const { hash } = useLocation()
  return (
    <nav aria-label="Workspace navigation" className="sidebar-nav">
      <p className="sidebar-caption">Workspace</p>
      {agent ? <>
        <a href="#shipments" title="Shipments" aria-current={hash !== '#hubs' ? 'location' : undefined} onClick={onNavigate}><Truck size={18} /><span>Shipments</span></a>
        <a href="#hubs" title="Hub management" aria-current={hash === '#hubs' ? 'location' : undefined} onClick={onNavigate}><Warehouse size={18} /><span>Hub management</span></a>
      </> : customerLinks.map(({ path, label, Icon }) => (
        <NavLink key={path} to={path} onClick={onNavigate} title={label}>
          <Icon aria-hidden="true" size={18} /><span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export function AppShell() {
  const { customer, role, logout } = useAuth()
  const { pathname } = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const menuButton = useRef(null)
  const closeButton = useRef(null)
  useEffect(() => {
    if (!mobileOpen) return
    const viewport = matchMedia('(max-width: 900px)')
    const trigger = menuButton.current
    closeButton.current?.focus()
    function closeOnEscape(event) {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    function closeOnDesktop(event) {
      if (!event.matches) setMobileOpen(false)
    }
    viewport.addEventListener('change', closeOnDesktop)
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      viewport.removeEventListener('change', closeOnDesktop)
      window.removeEventListener('keydown', closeOnEscape)
      if (viewport.matches) trigger?.focus()
    }
  }, [mobileOpen])
  const agent = role === 'agent'
  const name = customer?.name || (agent ? 'Agent' : 'Customer')
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

  return (
    <div className={`shell${collapsed ? ' shell-collapsed' : ''}${mobileOpen ? ' shell-mobile-open' : ''}`}>
      {mobileOpen && <button className="sidebar-scrim" tabIndex={-1} aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <aside className="sidebar" id="workspace-sidebar">
        <div className="sidebar-top">
          <NavLink to={agent ? '/agent' : '/dashboard'} aria-label="SwiftParcel home" onClick={() => setMobileOpen(false)}><Brand /></NavLink>
          <button className="icon-button mobile-close" ref={closeButton} aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={20} /></button>
        </div>
        <NavBar agent={agent} onNavigate={() => setMobileOpen(false)} />
        <div className="sidebar-bottom">
          {!agent && <NavLink to="/book" className="sidebar-quick" title="Create a shipment" onClick={() => setMobileOpen(false)}>
            <Package size={18} /><span>Create a shipment</span><ArrowUpRight size={15} />
          </NavLink>}
          <button className="collapse-button" onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed}>
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}<span>Collapse sidebar</span>
          </button>
        </div>
      </aside>
      <div className="workspace" inert={mobileOpen}>
        <header className="topbar">
          <button className="icon-button mobile-menu" ref={menuButton} aria-label="Open navigation" aria-controls="workspace-sidebar"
            aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}><Menu size={22} /></button>
          <div className="breadcrumb"><span>{agent ? 'Agent workspace' : 'Customer workspace'}</span><ChevronRight size={15} /><strong>{titles[pathname]}</strong></div>
          <div className="profile">
            <span className="avatar" aria-hidden="true">{initials}</span>
            <div className="profile-copy"><strong>{name}</strong><span>{agent ? 'Operations agent' : 'Customer'}</span></div>
            <button className="icon-button logout-button" onClick={logout} aria-label="Log out" title="Log out"><LogOut size={18} /></button>
          </div>
        </header>
        <main className="page" key={pathname}><Outlet /></main>
      </div>
    </div>
  )
}
