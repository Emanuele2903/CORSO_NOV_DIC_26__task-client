import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../AuthContext.jsx'

export default function Login() {
  const [email, setEmail] = useState('demo@example.com')
  const [password, setPassword] = useState('password')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const json = await api.post('/login', { email, password })
      login(json.token, json.user)
      navigate('/')
    } catch (err) {
      if (err.status === 422) {
        setError('Credenziali non valide.')
      } else {
        setError('Errore di connessione all’API.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card narrow">
      <h1>Accedi</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit" disabled={loading}>
          {loading ? 'Attendi…' : 'Entra'}
        </button>
      </form>
      <p className="hint">
        Utente demo: <code>demo@example.com</code> / <code>password</code>
      </p>
    </div>
  )
}
