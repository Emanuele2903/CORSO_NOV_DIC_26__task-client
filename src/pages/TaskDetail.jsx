import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import api from '../api'

export default function TaskDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [task, setTask] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let annullato = false
    api
      .get(`/tasks/${id}`)
      .then((json) => {
        if (!annullato) setTask(json.data)
      })
      .catch((err) => {
        if (annullato) return
        if (err.status === 403) {
          setError('Questo task non è tuo.')
        } else if (err.status === 404) {
          setError('Task non trovato.')
        } else {
          setError('Errore nel caricamento.')
        }
      })
    return () => {
      annullato = true
    }
  }, [id])

  async function handleDelete() {
    if (!window.confirm('Eliminare questo task?')) return
    try {
      await api.delete(`/tasks/${id}`)
      // Torno all'elenco con il messaggio di conferma.
      navigate('/', { state: { flash: 'Task eliminato.' } })
    } catch {
      setError('Errore durante l’eliminazione.')
    }
  }

  if (error) return <p className="error">{error}</p>
  if (!task) return <p>Caricamento…</p>

  return (
    <div className="card">
      <h1>{task.title}</h1>

      <dl className="detail">
        <dt>Stato</dt>
        <dd>{task.done ? 'Fatto' : 'Da fare'}</dd>

        <dt>Progetto</dt>
        <dd>{task.project ? task.project.name : '—'}</dd>

        <dt>Scadenza</dt>
        <dd>{task.due_date || '—'}</dd>

        <dt>Tag</dt>
        <dd>
          {task.tags && task.tags.length > 0
            ? task.tags.map((t) => (
                <span key={t.id} className="chip">{t.name}</span>
              ))
            : '—'}
        </dd>

        <dt>Note</dt>
        <dd>{task.notes || '—'}</dd>
      </dl>

      <div className="actions">
        <Link to={`/tasks/${task.id}/edit`} className="btn">Modifica</Link>
        <button onClick={handleDelete} className="btn danger">Elimina</button>
        <Link to="/" className="link-btn">← Torna all’elenco</Link>
      </div>
    </div>
  )
}
