import { Navigate } from 'react-router-dom'
import { useAuth } from '../AuthContext.jsx'

// Avvolge le pagine che richiedono il login. Se non c'è token, rimanda a /login.
export default function ProtectedRoute({ children }) {
  const { isLogged } = useAuth()
  return isLogged ? children : <Navigate to="/login" replace />
}
