import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import api from '../api'

export default function TaskList() {
  const location = useLocation();
  const [tasks, setTasks] = useState([]);
  const [meta, setMeta] = useState(null); //// Informazioni di paginazione restituite dall'API in json.meta.
  // Non le scriviamo noi nel controller: le aggiunge Laravel quando una
  // Resource collection riceve il risultato di paginate().
  // Qui usiamo current_page e last_page per la barra Precedente/Successiva;
  // ci sono anche total, per_page, from e to.
  // Resta null finché non arriva la prima risposta.
  const [q, setQ] = useState(''); // testo nella casella di ricerca
  const [applied, setApplied] = useState(''); // ricerca effettivamente applicata
  const [page, setPage] = useState(1);
  // Filtri che corrispondono ai parametri di GET /tasks in Laravel.
  const [projectId, setProjectId] = useState(''); // '' = tutti i progetti
  const [terminati, setTerminati] = useState(''); // '' = tutti, '1' = fatti, '0' = da fare
  const [projects, setProjects] = useState([]); // voci della tendina dei progetti
  const [reloadTick, setReloadTick] = useState(0); // per ricaricare dopo un'eliminazione
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  // Messaggio di successo arrivato da un'altra pagina (creazione/modifica).
  const [flash, setFlash] = useState(location.state?.flash || null);

  // Pulisco lo stato di navigazione così il messaggio non ricompare a un refresh.
  useEffect(() => {
    if (location.state?.flash) {
      window.history.replaceState({}, '');
    }
  }, []);

  // Carico una volta sola l'elenco dei progetti per la tendina del filtro.
  useEffect(() => {
    api
      .get('/projects')
      .then(json => setProjects(json.data))
      .catch(() => {console.log("errore nel caricamento dei progetti")}); // senza progetti la tendina resta su "Tutti i progetti"
  }, []);

  // Ricarico quando cambia pagina, ricerca, filtri, o dopo un'eliminazione.
  useEffect(() => {
    let annullato = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        // URLSearchParams costruisce la query string (?q=...&page=...)
        // e codifica i caratteri speciali del testo cercato.
        // I filtri vuoti non si mandano: per Laravel un parametro assente
        // significa "nessun filtro".
        const filtri = {q: applied, page};
        if (projectId) filtri.project_id = projectId;
        if (terminati !== '') filtri.terminati = terminati;
        const params = new URLSearchParams(filtri);
        const json = await api.get(`/tasks?${params}`);
        if (!annullato) {
          setTasks(json.data);
          setMeta(json.meta);
        }
      } catch {
        if (!annullato) setError('Errore nel caricamento dei task.');
      } finally {
        if (!annullato) setLoading(false);
      }
    }
    load();
    return () => {
      annullato = true;
    };
  }, [page, applied, projectId, terminati, reloadTick]);

  function handleSearch(e) {
    e.preventDefault();
    setPage(1);
    setApplied(q);
  }

  async function handleDelete(id) {
    if (!window.confirm('Eliminare questo task?')) return;
    try {
      await api.delete(`/tasks/${id}`);
      setFlash('Task eliminato.');
      setReloadTick(n => n + 1); // forza il ricaricamento dell'elenco
    } catch {
      setError('Errore durante l’eliminazione.');
    }
  }

  return (
    <div>
      <h1>I miei task</h1>

      {flash && (
        <div className="flash" role="status">
          <span>{flash}</span>
          <button className="flash-x" onClick={() => setFlash(null)} aria-label="Chiudi">
            ×
          </button>
        </div>
      )}

      <form onSubmit={handleSearch} className="toolbar">
        <input
          type="text"
          placeholder="Cerca nel titolo o nelle note…"
          value={q}
          onChange={e => setQ(e.target.value)}
        />
        <button type="submit">Cerca</button>

        {/* Seconda riga: i filtri si applicano subito, senza premere Cerca. */}
        <div className="filtri">
          <select
            value={projectId}
            onChange={e => {
              setProjectId(e.target.value);
              setPage(1);
            }}>
            <option value="">Tutti i progetti</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={terminati}
            onChange={e => {
              setTerminati(e.target.value);
              setPage(1);
            }}>
            <option value="">Tutti gli stati</option>
            <option value="0">Da fare</option>
            <option value="1">Fatti</option>
          </select>

          {(applied || projectId || terminati) && (
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                setQ('');
                setApplied('');
                setProjectId('');
                setTerminati('');
                setPage(1);
              }}>
              Rimuovi tutti i filtri
            </button>
          )}
        </div>
      </form>

      {loading && <p>Caricamento…</p>}
      {error && <p className="error">{error}</p>}

      {!loading && !error && tasks.length === 0 && <p>Nessun task.</p>}

      <ul className="list">
        {tasks.map(task => (
          <li key={task.id} className={task.done ? 'done' : ''}>
            <div className="row-main">
              <Link to={`/tasks/${task.id}`} className="title">
                {task.title}
              </Link>
              <span className="meta-row">
                {task.project && <span className="chip">{task.project.name}</span>}
                {task.done ?
                  <span className="badge ok">fatto</span>
                : <span className="badge">da fare</span>}
                {task.due_date && <span className="due">scade {task.due_date}</span>}
              </span>
            </div>
            <div className="row-actions">
              <Link to={`/tasks/${task.id}`}>Apri</Link>
              <Link to={`/tasks/${task.id}/edit`}>Modifica</Link>
              <button type="button" className="link-btn danger-text" onClick={() => handleDelete(task.id)}>
                Elimina
              </button>
            </div>
          </li>
        ))}
      </ul>

      {meta && meta.last_page > 1 && (
        <div className="pager">
          <button disabled={meta.current_page <= 1} onClick={() => setPage(meta.current_page - 1)}>
            ← Precedente
          </button>
          <span>
            Pagina {meta.current_page} di {meta.last_page}
          </span>
          <button disabled={meta.current_page >= meta.last_page} onClick={() => setPage(meta.current_page + 1)}>
            Successiva →
          </button>
        </div>
      )}
    </div>
  );
}
