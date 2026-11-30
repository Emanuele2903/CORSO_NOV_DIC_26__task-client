# Task manager — API Laravel + client React

Progetto nuovo per la parte API REST (giorni 12–13). Nessun residuo del bookshelf.

**Dominio:** `Task` (il proprietario è un `User`) appartiene a un `Project`
(relazione 1‑N) e ha molti `Tag` (relazione N‑N). Stessa struttura didattica del
giorno 12, dati diversi.

**Due cartelle:**
- `task-api-files/` → i file dell'app Laravel, da copiare su un progetto Laravel appena creato.
- `task-client/` → il client React (Vite), completo e già compilato con successo qui.

> ⚠️ **Onestà sul collaudo.** Il client React l'ho installato e compilato nel mio
> ambiente (`npm run build` passa). Il **Laravel NON l'ho eseguito**: il mio
> ambiente non può scaricare i pacchetti di Composer (packagist bloccato dal
> proxy di rete). Ho controllato la **sintassi** di tutti i 21 file PHP con
> `php -l` (nessun errore), ma la prima esecuzione vera la fai tu coi comandi qui
> sotto. Se qualcosa non torna, mandami l'errore esatto e lo sistemo.

---

## 1. API Laravel — setup

Ambiente: PHP 8.3, MariaDB (utente/password `corso`), terminale Git Bash.

### 1.1 Crea il progetto base
```bash
composer create-project laravel/laravel task-api
cd task-api
```

### 1.2 Crea il database e configura `.env`
In MariaDB:
```sql
CREATE DATABASE task_api;
```
Nel file `.env` del progetto, metti la connessione MySQL (di default Laravel usa
sqlite, va cambiata):
```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=task_api
DB_USERNAME=corso
DB_PASSWORD=corso
```

### 1.3 Installa l'API e Sanctum
```bash
php artisan install:api
```
Questo comando crea `routes/api.php`, la migrazione `personal_access_tokens`,
registra le rotte `api` e installa Sanctum. Se chiede *"Run migrations?"* puoi
rispondere **no**: le lanciamo dopo aver copiato i file.

### 1.4 Copia i file preparati
Copia il **contenuto** di `task-api-files/` dentro la cartella `task-api/`,
sovrascrivendo quando richiesto. Nel dettaglio:

| File | Nuovo o sovrascrive |
|---|---|
| `app/Models/User.php` | **sovrascrive** (ho aggiunto `HasApiTokens` e la relazione `tasks()`) |
| `app/Models/Project.php`, `Tag.php`, `Task.php` | nuovi |
| `app/Http/Controllers/Api/*` (4 file) | nuovi |
| `app/Http/Requests/TaskRequest.php` | nuovo |
| `app/Http/Resources/*` (3 file) | nuovi |
| `database/migrations/2025_01_01_0000*` (4 file) | nuovi |
| `database/factories/*` (3 file) | nuovi |
| `database/seeders/DatabaseSeeder.php` | **sovrascrive** |
| `routes/api.php` | **sovrascrive** quello creato da `install:api` |

### 1.5 Crea le tabelle e i dati demo
```bash
php artisan migrate:fresh --seed
```
Crea gli utenti demo, i progetti, i tag e ~20 task.

### 1.6 Avvia
```bash
php artisan serve
```
API su `http://localhost:8000`.

**Utenti demo (password `password`):**
- `demo@example.com` → ha 15 task
- `prova@example.com` → ha 5 task (serve a dimostrare che ognuno vede solo i propri)

---

## 2. Client React — setup

```bash
cd task-client
npm install
cp .env.example .env     # VITE_API_URL è già http://localhost:8000/api
npm run dev
```
App su `http://localhost:5173`. **Avvia prima l'API** (`php artisan serve`), poi il client.

Login con `demo@example.com` / `password`. Da lì: elenco con ricerca e
paginazione, dettaglio, creazione/modifica/eliminazione.

Nota CORS: Laravel 11+ ha già il CORS attivo su `api/*` con origin `*`, e qui
usiamo token Bearer (non cookie di sessione), quindi il client su `:5173` chiama
l'API su `:8000` senza configurazione aggiuntiva.

---

## 3. Collaudo con Thunder Client

1. **Login** — `POST http://localhost:8000/api/login`
   - Header: `Accept: application/json`
   - Body JSON: `{"email":"demo@example.com","password":"password"}`
   - Nella risposta trovi `token`. Copialo.

2. Per **tutte** le altre chiamate protette, aggiungi gli header:
   - `Accept: application/json`
   - `Authorization: Bearer <IL_TUO_TOKEN>`

| Metodo | URL | Body / note |
|---|---|---|
| GET | `/api/tasks` | elenco paginato (10 per pagina) |
| GET | `/api/tasks?q=latte&page=2` | ricerca + pagina |
| GET | `/api/projects` | lista progetti |
| GET | `/api/tags` | lista tag |
| POST | `/api/tasks` | `{"title":"Comprare il latte","project_id":2,"tag_ids":[1,3],"done":false,"due_date":"2026-12-01","notes":"scremato"}` → 201 |
| GET | `/api/tasks/1` | dettaglio |
| PUT | `/api/tasks/1` | `{"title":"Titolo aggiornato","done":true}` — il **titolo è sempre obbligatorio** anche in modifica |
| DELETE | `/api/tasks/1` | → 204 (nessun contenuto) |
| POST | `/api/logout` | cancella il token usato |

**Prova dell'autorizzazione per proprietario:** fai login come
`prova@example.com`, poi `GET /api/tasks/1` (un task di `demo`) → deve
rispondere **403**.

**Codici che vedrai:** 200 ok, 201 creato, 204 cancellato, 401 token
mancante/scaduto, 403 non è tuo, 404 inesistente, 422 validazione fallita (gli
errori per campo stanno in `errors`).

---

## 4. Mappa dei file (cosa guardare con gli allievi)

**API**
- `routes/api.php` — rotte pubbliche (register, login) e protette (`auth:sanctum`).
- `app/Http/Controllers/Api/AuthController.php` — register/login/logout a token.
- `app/Http/Controllers/Api/TaskController.php` — CRUD, ricerca, paginazione, autorizzazione per proprietario.
- `app/Http/Requests/TaskRequest.php` — validazione.
- `app/Http/Resources/TaskResource.php` — forma del JSON in uscita (`whenLoaded`).
- `app/Models/Task.php` — `$fillable`, cast, relazioni, scope `search`.

**React**
- `src/api.js` — chiamate con `fetch`, token Bearer automatico + gestione 401.
- `src/AuthContext.jsx` — stato di login condiviso.
- `src/pages/TaskList.jsx` — ricerca + paginazione.
- `src/pages/TaskForm.jsx` — create/edit, gestione errori 422 per campo.
- `src/components/ProtectedRoute.jsx` — rotte che richiedono login.
