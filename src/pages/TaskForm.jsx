import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../api'

export default function TaskForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()

  // Campi del form.
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [done, setDone] = useState(false)
  const [dueDate, setDueDate] = useState('')
  const [projectId, setProjectId] = useState('')
  const [tagIds, setTagIds] = useState([])

  // Liste per le tendine.
  const [projects, setProjects] = useState([])
  const [tags, setTags] = useState([])

  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [fatalError, setFatalError] = useState(null)

  // Carico progetti e tag, e (in modifica) il task da editare.
  useEffect(() => {
    let annullato = false

    async function load() {
      try {
        const [projectsJson, tagsJson] = await Promise.all([
          api.get('/projects'),
          api.get('/tags'),
        ])
        if (annullato) return
        setProjects(projectsJson.data)
        setTags(tagsJson.data)

        if (isEdit) {
          const json = await api.get(`/tasks/${id}`)
          if (annullato) return
          const t = json.data
          setTitle(t.title || '')
          setNotes(t.notes || '')
          setDone(Boolean(t.done))
          setDueDate(t.due_date || '')
          setProjectId(t.project ? String(t.project.id) : '')
          setTagIds(t.tags ? t.tags.map((x) => String(x.id)) : [])
        }
      } catch (err) {
        if (annullato) return
        if (err.status === 403) {
          setFatalError('Questo task non è tuo.')
        } else {
          setFatalError('Errore nel caricamento dei dati.')
        }
      }
    }

    load()
    return () => {
      annullato = true
    }
  }, [id, isEdit])

  async function handleSubmit(e) {
    e.preventDefault()
    setErrors({})
    setLoading(true)

    const payload = {
      title,
      notes: notes || null,
      done,
      due_date: dueDate || null,
      project_id: projectId ? Number(projectId) : null,
      tag_ids: tagIds.map((x) => Number(x)),
    }

    try {
      if (isEdit) {
        await api.put(`/tasks/${id}`, payload)
        // Torno all'elenco con un messaggio di conferma.
        navigate('/', { state: { flash: 'Task aggiornato.' } })
      } else {
        await api.post('/tasks', payload)
        navigate('/', { state: { flash: 'Task creato.' } })
      }
    } catch (err) {
      if (err.status === 422) {
        // Laravel manda gli errori per campo: api.js li mette in err.errors.
        setErrors(err.errors)
      } else {
        setFatalError('Errore durante il salvataggio.')
      }
    } finally {
      setLoading(false)
    }
  }

  function toggleTag(e) {
    const selected = Array.from(e.target.selectedOptions).map((o) => o.value)
    setTagIds(selected)
  }

  if (fatalError) return <p className="error">{fatalError}</p>

  return (
    <div className="card">
      <h1>{isEdit ? 'Modifica task' : 'Nuovo task'}</h1>

      <form onSubmit={handleSubmit}>
        <label>
          Titolo
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          {errors.title && <span className="error">{errors.title[0]}</span>}
        </label>

        <label>
          Note
          <textarea
            value={notes}
            rows={3}
            onChange={(e) => setNotes(e.target.value)}
          />
          {errors.notes && <span className="error">{errors.notes[0]}</span>}
        </label>

        <label className="checkbox">
          <input
            type="checkbox"
            checked={done}
            onChange={(e) => setDone(e.target.checked)}
          />
          Fatto
        </label>

        <label>
          Scadenza
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
          {errors.due_date && <span className="error">{errors.due_date[0]}</span>}
        </label>

        <label>
          Progetto
          <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">— nessuno —</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          {errors.project_id && <span className="error">{errors.project_id[0]}</span>}
        </label>

        <label>
          Tag (tieni premuto Ctrl per sceglierne più d’uno)
          <select multiple size={6} value={tagIds} onChange={toggleTag}>
            {tags.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          {errors.tag_ids && <span className="error">{errors.tag_ids[0]}</span>}
        </label>

        <div className="actions">
          <button type="submit" disabled={loading}>
            {loading ? 'Salvo…' : 'Salva'}
          </button>
          <button type="button" className="link-btn" onClick={() => navigate(-1)}>
            Annulla
          </button>
        </div>
      </form>
    </div>
  )
}
