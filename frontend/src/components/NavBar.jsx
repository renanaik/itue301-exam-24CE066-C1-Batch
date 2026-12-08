import { NavLink } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export default function NavBar() {
  const { role, logout } = useAuth()
  return (
    <nav aria-label="Main navigation">
      <NavLink to="/">SwiftParcel</NavLink>
      {role === 'customer' && <>
        <NavLink to="/book">Book Parcel</NavLink>
        <NavLink to="/my-parcels">My Parcels</NavLink>
      </>}
      {role === 'agent' && <NavLink to="/agent">Agent Panel</NavLink>}
      {role ? <button onClick={logout}>Log out</button> : <NavLink to="/login">Log in</NavLink>}
    </nav>
  )
}
