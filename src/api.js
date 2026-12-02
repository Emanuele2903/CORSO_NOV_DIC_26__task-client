// Tutte le chiamate all'API partono da qui. caca
// Usiamo fetch, la funzione già presente nel browser: nessuna libreria da installare.

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

async function request(method, path, body) {
  const headers = {Accept: 'application/json'};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  // Se ho un token lo attacco all'header Authorization: Bearer <token>.
  // È così che Sanctum riconosce l'utente.
  const token = localStorage.getItem('token');
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  // 401: token mancante o scaduto. Svuoto e rimando al login.
  if (res.status === 401) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    if (window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
  }

  // 204 No Content (dopo un DELETE): non c'è corpo da leggere.
  if (res.status === 204) {
    return null;
  }
const json = await res.json().catch(() => null);
  

  // fetch NON considera un errore le risposte 4xx e 5xx: res.ok è false,
  // ma la promessa si risolve comunque. Il controllo va fatto a mano.
  if (!res.ok) {
    const err = new Error(json?.message || `Errore ${res.status}`);
    err.status = res.status;
    err.errors = json?.errors || {}; // errori di validazione per campo (422)
    throw err;
  }

  return json;
}

// Una funzione per ogni metodo HTTP. Restituiscono il JSON già letto.
const api = {
  get: path => request('GET', path),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  delete: path => request('DELETE', path)
};

export default api;

