import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext.jsx'
import api from '../api'

export default function Nav() {
  const { isLogged, user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    try {
      await api.post('/logout')
    } catch {
      // Anche se la chiamata fallisce, localmente esco comunque.
    }
    logout()
    navigate('/login')
  }

  return (
    <header className="nav">
      <Link to="/" className="brand">Task manager</Link>
      <nav>
        {isLogged ? (
          <>
            <Link to="/tasks/new">+ Nuovo task</Link>
            <span className="user">{user?.name}</span>
            <button onClick={handleLogout} className="link-btn">Esci</button>
          </>
        ) : (
          <Link to="/login">Entra</Link>
        )}
      </nav>
    </header>
  )
}
