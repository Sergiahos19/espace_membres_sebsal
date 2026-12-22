import { Moon, Sun, Eye, EyeOff, LayoutDashboard, Users, ShieldCheck, BriefcaseBusiness, ListTodo, CalendarDays, MessageSquare, Bell, FileSignature, History, Settings, LogOut, Menu, X } from 'lucide-react'
import { FormEvent, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import logo from './assets/logo.jpeg'

const API = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

async function readJson(response: Response) {
  const contentType = response.headers.get('content-type') || ''
  const text = await response.text()
  if (!contentType.includes('application/json')) {
    throw new Error(text.includes('<!doctype') || text.includes('<html')
      ? 'API indisponible: le serveur backend n’est pas démarré.'
      : 'Réponse invalide du serveur.')
  }
  try {
    return JSON.parse(text)
  } catch {
    throw new Error('Réponse JSON invalide du serveur.')
  }
}

async function apiRequest(path: string) {
  const token = sessionStorage.getItem('sebsal-access')
  const response = await fetch(`${API}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  const data = await readJson(response)
  if (response.status === 401) {
    sessionStorage.removeItem('sebsal-access')
    window.location.assign('/login')
  }
  if (!response.ok) throw new Error(data.message ?? 'Impossible de charger les données.')
  return data
}

async function apiMutation(path: string, method: 'POST' | 'PATCH', body: unknown) {
  const token = sessionStorage.getItem('sebsal-access')
  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  })
  const data = await readJson(response)
  if (response.status === 401) {
    sessionStorage.removeItem('sebsal-access')
    window.location.assign('/login')
  }
  if (!response.ok) throw new Error(data.message ?? 'Opération impossible.')
  return data
}

function useTheme() {
  const [dark, setDark] = useState(() => localStorage.getItem('sebsal-theme') === 'dark')
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('sebsal-theme', dark ? 'dark' : 'light')
  }, [dark])
  return { dark, setDark }
}

function InitOrLogin() {
  const [status, setStatus] = useState<{ initialized?: boolean; requiresInitialization?: boolean } | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [passwordVisible, setPasswordVisible] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    fetch(`${API}/auth/init-status`).then(async (response) => {
      const data = await readJson(response)
      if (!response.ok) throw new Error(data.message ?? 'Backend indisponible')
      return data
    }).then(setStatus).catch((reason: Error) => setError(reason.message))
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError('')
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')
    if (!status?.requiresInitialization && (!email || !password)) {
      setError('Veuillez renseigner votre adresse e-mail et votre mot de passe.')
      setLoading(false)
      return
    }
    const body = status?.requiresInitialization
      ? Object.fromEntries(form.entries())
      : { email, password }

    try {
      const response = await fetch(`${API}/auth/${status?.requiresInitialization ? 'initialize-super-admin' : 'login'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await readJson(response)
      if (!response.ok) throw new Error(data.message ?? 'Opération refusée')
      if (status?.requiresInitialization) {
        setStatus({ initialized: true, requiresInitialization: false })
      } else {
        sessionStorage.setItem('sebsal-access', data.accessToken)
        navigate('/app')
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Opération impossible')
    } finally {
      setLoading(false)
    }
  }

  if (!status && !error) return <PublicFrame><div className="loading-state">Connexion au service sécurisé...</div></PublicFrame>

  return (
    <PublicFrame>
      <form className="auth-card" onSubmit={submit}>
        <p className="eyebrow">{status?.requiresInitialization ? 'Premier démarrage' : 'Accès réservé'}</p>
        <h1>{status?.requiresInitialization ? 'Créer l’administrateur principal' : 'Connexion'}</h1>
        {error && <div className="form-error" role="alert">{error}</div>}
        {status?.requiresInitialization ? (
          <>
            <label>Prénom<input name="firstName" required minLength={2} /></label>
            <label>Nom<input name="lastName" required minLength={2} /></label>
            <label>Adresse e-mail<input name="email" type="email" required /></label>
            <label>Mot de passe
              <div className="password-input">
                <input name="password" type={passwordVisible ? 'text' : 'password'} required minLength={12} />
                <button type="button" className="password-toggle" aria-label={passwordVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onClick={() => setPasswordVisible((visible) => !visible)}>
                  {passwordVisible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
            <p className="password-rule">12 caractères minimum, avec majuscule, minuscule, chiffre et symbole.</p>
          </>
        ) : (
          <>
            <label>Adresse e-mail<input name="email" type="email" autoComplete="username" required /></label>
            <label>Mot de passe
              <div className="password-input">
                <input name="password" type={passwordVisible ? 'text' : 'password'} autoComplete="current-password" required />
                <button type="button" className="password-toggle" aria-label={passwordVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onClick={() => setPasswordVisible((visible) => !visible)}>
                  {passwordVisible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
            <button type="button" className="forgot-link" onClick={() => navigate('/forgot-password')}>Mot de passe oublié ?</button>
          </>
        )}
        <button className="primary-button" type="submit" disabled={loading}>{loading ? 'Traitement...' : status?.requiresInitialization ? 'Créer le compte principal' : 'Se connecter'}</button>
      </form>
    </PublicFrame>
  )
}

function PublicFrame({ children }: { children: React.ReactNode }) {
  const { dark, setDark } = useTheme()
  return (
    <main className="public-shell">
      <header className="topbar">
        <Brand />
        <button className="icon-button" type="button" aria-label="Changer le thème" onClick={() => setDark((value) => !value)}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
      </header>
      {children}
    </main>
  )
}

function Brand() {
  return <div className="brand"><img className="brand-logo" src={logo} alt="SEBSAL" /><div><strong>SEBSAL</strong><span>Espace membres</span></div></div>
}

const navigation = [
  { to: '/app', label: 'Tableau de bord', icon: LayoutDashboard },
  { to: '/app/members', label: 'Membres', icon: Users },
  { to: '/app/roles', label: 'Rôles', icon: ShieldCheck },
  { to: '/app/projects', label: 'Projets', icon: BriefcaseBusiness },
  { to: '/app/tasks', label: 'Tâches', icon: ListTodo },
  { to: '/app/calendar', label: 'Calendrier', icon: CalendarDays },
  { to: '/app/discussions', label: 'Discussions', icon: MessageSquare },
  { to: '/app/notifications', label: 'Notifications', icon: Bell },
  { to: '/app/contracts', label: 'Contrats', icon: FileSignature },
  { to: '/app/audit', label: 'Historique', icon: History },
  { to: '/app/settings', label: 'Paramètres', icon: Settings },
]

function Workspace() {
  const [open, setOpen] = useState(false)
  const { dark, setDark } = useTheme()
  const navigate = useNavigate()

  function logout() {
    sessionStorage.removeItem('sebsal-access')
    navigate('/login')
  }

  return (
    <div className="workspace">
      <aside className={open ? 'sidebar open' : 'sidebar'}>
        <div className="sidebar-head"><Brand /><button className="icon-button close-menu" type="button" aria-label="Fermer" onClick={() => setOpen(false)}><X size={18} /></button></div>
        <nav aria-label="Navigation principale">
          {navigation.map(({ to, label, icon: Icon }) => <a key={to} href={to} onClick={() => setOpen(false)}><Icon size={18} /><span>{label}</span></a>)}
        </nav>
        <button className="logout-button" type="button" onClick={logout}><LogOut size={18} /><span>Déconnexion</span></button>
      </aside>
      {open && <button className="menu-backdrop" aria-label="Fermer le menu" onClick={() => setOpen(false)} />}
      <div className="workspace-main">
        <header className="workspace-topbar">
          <button className="icon-button mobile-menu" type="button" aria-label="Ouvrir le menu" onClick={() => setOpen(true)}><Menu size={18} /></button>
          <div className="topbar-actions"><button className="icon-button" type="button" aria-label="Changer le thème" onClick={() => setDark((value) => !value)}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button></div>
        </header>
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="members" element={<ModulePage title="Membres" />} />
          <Route path="roles" element={<ModulePage title="Rôles et permissions" />} />
          <Route path="projects" element={<ModulePage title="Projets" />} />
          <Route path="tasks" element={<ModulePage title="Tâches" />} />
          <Route path="calendar" element={<ModulePage title="Calendrier" />} />
          <Route path="discussions" element={<ModulePage title="Discussions" />} />
          <Route path="notifications" element={<ModulePage title="Notifications" />} />
          <Route path="contracts" element={<ModulePage title="Contrats" />} />
          <Route path="audit" element={<ModulePage title="Historique et sécurité" />} />
          <Route path="settings" element={<ModulePage title="Paramètres" />} />
        </Routes>
      </div>
    </div>
  )
}

function Dashboard() {
  const [counts, setCounts] = useState({ members: '—', projects: '—', tasks: '—', meetings: '—' })
  const [activities, setActivities] = useState<any[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      apiRequest('/members').catch(() => []),
      apiRequest('/projects').catch(() => []),
      apiRequest('/tasks').catch(() => []),
      apiRequest('/calendar/events').catch(() => []),
      apiRequest('/activities').catch(() => []),
    ]).then(([members, projects, tasks, meetings, activityData]) => {
      setCounts({
        members: String(Array.isArray(members) ? members.length : 0),
        projects: String(Array.isArray(projects) ? projects.length : 0),
        tasks: String(Array.isArray(tasks) ? tasks.length : 0),
        meetings: String(Array.isArray(meetings) ? meetings.length : 0),
      })
      setActivities(Array.isArray(activityData) ? activityData : [])
    }).catch((reason: Error) => setError(reason.message))
  }, [])

  return (
    <main className="content">
      <div className="page-heading"><div><p className="eyebrow">Vue organisationnelle</p><h1>Tableau de bord</h1></div></div>
      {error && <div className="form-error" role="alert">{error}</div>}
      <section className="metric-grid">
        <Metric label="Membres" value={counts.members} />
        <Metric label="Projets actifs" value={counts.projects} />
        <Metric label="Tâches" value={counts.tasks} />
        <Metric label="Événements" value={counts.meetings} />
      </section>
      <section className="content-panel">
        <h2>Activité récente</h2>
        {activities.length === 0 ? <div className="empty-state">Aucune activité à afficher pour le moment.</div> : <DataList data={activities} />}
      </section>
    </main>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return <article className="metric"><span>{label}</span><strong>{value}</strong></article>
}

function ModulePage({ title }: { title: string }) {
  const [data, setData] = useState<any[] | null>(null)
  const [error, setError] = useState('')
  const endpoints: Record<string, string | null> = {
    'Membres': '/members',
    'Rôles et permissions': '/roles',
    'Projets': '/projects',
    'Tâches': '/tasks',
    'Calendrier': '/calendar/events',
    'Discussions': '/conversations/general',
    'Notifications': '/notifications',
    'Contrats': '/contracts',
    'Historique et sécurité': '/audit',
    'Paramètres': null,
  }

  function load() {
    const endpoint = endpoints[title]
    if (!endpoint) {
      setData([])
      return
    }
    setError('')
    apiRequest(endpoint).then((result) => setData(Array.isArray(result) ? result : result.items ?? [])).catch((reason: Error) => {
      setData([])
      setError(reason.message)
    })
  }

  useEffect(() => { load() }, [title])

  return (
    <main className="content">
      <div className="page-heading"><div><p className="eyebrow">Espace membres</p><h1>{title}</h1></div></div>
      {error && <div className="form-error" role="alert">{error}</div>}
      {title !== 'Paramètres' && title !== 'Discussions' && title !== 'Notifications' && title !== 'Contrats' && title !== 'Historique et sécurité' && (
        <CreateModulePanel title={title} onCreated={() => load()} />
      )}
      <section className="content-panel">
        {title === 'Paramètres' ? (
          <SettingsPanel />
        ) : data === null ? (
          <div className="empty-state">Chargement...</div>
        ) : data.length === 0 ? (
          <div className="empty-state">Aucune donnée enregistrée pour le moment.</div>
        ) : (
          <DataList data={data} />
        )}
      </section>
    </main>
  )
}

function CreateModulePanel({ title, onCreated }: { title: string; onCreated: () => void }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setMessage('')
    const form = new FormData(event.currentTarget)
    const values = Object.fromEntries(Array.from(form.entries()).filter(([, value]) => String(value).trim() !== ''))
    const tokenPayload = decodeJwtPayload(sessionStorage.getItem('sebsal-access'))
    const body = { ...values, ...(title === 'Projets' || title === 'Tâches' || title === 'Calendrier' ? { ownerId: tokenPayload?.sub } : {}) }
    const paths: Record<string, string> = {
      'Membres': '/members',
      'Rôles et permissions': '/roles',
      'Projets': '/projects',
      'Tâches': '/tasks',
      'Calendrier': '/calendar/events',
    }
    try {
      await apiMutation(paths[title], 'POST', body)
      setMessage('Enregistrement créé.')
      setOpen(false)
      onCreated()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Création impossible.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="content-panel module-actions">
      <div className="module-actions-head">
        <h2>Actions</h2>
        <button className="primary-button compact" type="button" onClick={() => setOpen((value) => !value)}>{open ? 'Fermer' : 'Créer'}</button>
      </div>
      {message && <div className="form-success" role="status">{message}</div>}
      {error && <div className="form-error" role="alert">{error}</div>}
      {open && (
        <form className="create-form" onSubmit={submit}>
          {title === 'Membres' && <><label>Prénom<input name="firstName" required /></label><label>Nom<input name="lastName" required /></label><label>Adresse e-mail<input name="email" type="email" required /></label><label>Téléphone<input name="phone" /></label></>}
          {title === 'Rôles et permissions' && <><label>Nom du rôle<input name="name" required /></label><label>Description<input name="description" /></label></>}
          {title === 'Projets' && <><label>Nom<input name="name" required /></label><label>Description<textarea name="description" /></label><label>Objectifs<textarea name="objectives" /></label><label>Date de début<input name="startDate" type="date" /></label><label>Date de fin<input name="endDate" type="date" /></label></>}
          {title === 'Tâches' && <><label>Titre<input name="title" required /></label><label>Description<textarea name="description" /></label><label>ID projet (optionnel)<input name="projectId" /></label><label>Échéance<input name="dueAt" type="datetime-local" /></label></>}
          {title === 'Calendrier' && <><label>Titre<input name="title" required /></label><label>Description<textarea name="description" /></label><label>Début<input name="startAt" type="datetime-local" required /></label><label>Fin<input name="endAt" type="datetime-local" /></label><label>Lieu<input name="location" /></label></>}
          <button className="primary-button" type="submit" disabled={loading}>{loading ? 'Enregistrement...' : 'Enregistrer'}</button>
        </form>
      )}
    </section>
  )
}

function decodeJwtPayload(token: string | null) {
  if (!token) return null
  try {
    return JSON.parse(decodeURIComponent(Array.from(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).map((char) => `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`).join(''))) as { sub?: string }
  } catch {
    return null
  }
}

function SettingsPanel() {
  const { dark, setDark } = useTheme()
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    apiRequest('/auth/me').then(setProfile).catch((reason: Error) => setError(reason.message)).finally(() => setLoading(false))
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setMessage('')
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      const response = await apiMutation('/auth/me', 'PATCH', Object.fromEntries(form.entries()))
      setProfile(response)
      setMessage('Profil enregistré.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Impossible d’enregistrer le profil.')
    } finally {
      setLoading(false)
    }
  }

  if (!profile && loading) return <div className="empty-state">Chargement du profil...</div>
  return (
    <form className="settings-panel" onSubmit={submit}>
      <h2>Mon profil</h2>
      {message && <div className="form-success" role="status">{message}</div>}
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="settings-grid">
        <label>Prénom<input name="firstName" defaultValue={profile?.profile?.firstName ?? ''} required /></label>
        <label>Nom<input name="lastName" defaultValue={profile?.profile?.lastName ?? ''} required /></label>
        <label>Adresse e-mail<input name="email" type="email" defaultValue={profile?.email ?? ''} required /></label>
        <label>Téléphone<input name="phone" defaultValue={profile?.profile?.phone ?? ''} /></label>
        <label>Fonction<input name="jobTitle" defaultValue={profile?.profile?.jobTitle ?? ''} /></label>
        <label>Description<textarea name="description" defaultValue={profile?.profile?.description ?? ''} /></label>
      </div>
      <label className="settings-row"><span>Thème sombre</span><input type="checkbox" checked={dark} onChange={(event) => setDark(event.target.checked)} /></label>
      <button className="primary-button" type="submit" disabled={loading}>{loading ? 'Enregistrement...' : 'Enregistrer le profil'}</button>
    </form>
  )
}

function DataList({ data }: { data: any[] }) {
  const keys = Array.from(new Set(data.flatMap((item) => Object.keys(item ?? {}).filter((key) => !['passwordHash', 'refreshHash', 'tokenHash'].includes(key)).slice(0, 5))))
  return (
    <div className="data-list">
      {data.map((item, index) => (
        <article className="data-record" key={item.id ?? index}>
          {keys.map((key) => (
            <div className="data-field" key={key}><span>{key}</span><strong>{formatValue(item[key])}</strong></div>
          ))}
        </article>
      ))}
    </div>
  )
}

function formatValue(value: unknown) {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setMessage('')
    setError('')
    const form = new FormData(event.currentTarget)

    try {
      const response = await fetch(`${API}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.get('email') }),
      })
      const data = await readJson(response)
      if (!response.ok) throw new Error(data.message ?? 'Demande impossible')
      setMessage(data.message)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Demande impossible')
    } finally {
      setLoading(false)
    }
  }

  return (
    <PublicFrame>
      <form className="auth-card" onSubmit={submit}>
        <p className="eyebrow">Récupération du compte</p>
        <h1>Mot de passe oublié</h1>
        {message && <div className="form-success" role="status">{message}</div>}
        {error && <div className="form-error" role="alert">{error}</div>}
        <label>Adresse e-mail<input name="email" type="email" autoComplete="email" required /></label>
        <button className="primary-button" type="submit" disabled={loading}>{loading ? 'Envoi...' : 'Envoyer le lien de réinitialisation'}</button>
        <button type="button" className="forgot-link" onClick={() => navigate('/login')}>Retour à la connexion</button>
      </form>
    </PublicFrame>
  )
}

function ResetPasswordPage() {
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const token = new URLSearchParams(window.location.search).get('token') ?? ''

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setMessage('')
    setError('')
    const form = new FormData(event.currentTarget)
    const password = String(form.get('password'))
    const confirmation = String(form.get('confirmation'))

    if (password !== confirmation) {
      setError('Les deux mots de passe ne correspondent pas.')
      setLoading(false)
      return
    }

    try {
      const response = await fetch(`${API}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      })
      const data = await readJson(response)
      if (!response.ok) throw new Error(data.message ?? 'Lien invalide')
      setMessage(data.message)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Réinitialisation impossible')
    } finally {
      setLoading(false)
    }
  }

  return (
    <PublicFrame>
      <form className="auth-card" onSubmit={submit}>
        <p className="eyebrow">Sécurité du compte</p>
        <h1>Nouveau mot de passe</h1>
        {message && <div className="form-success" role="status">{message}<br /><button type="button" className="forgot-link" onClick={() => navigate('/login')}>Retour à la connexion</button></div>}
        {error && <div className="form-error" role="alert">{error}</div>}
        {!token && <div className="form-error" role="alert">Lien de réinitialisation manquant.</div>}
        <label>Nouveau mot de passe
          <div className="password-input">
            <input name="password" type={passwordVisible ? 'text' : 'password'} minLength={12} autoComplete="new-password" required />
            <button type="button" className="password-toggle" aria-label={passwordVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onClick={() => setPasswordVisible((visible) => !visible)}>{passwordVisible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
        </label>
        <label>Confirmer le mot de passe
          <div className="password-input">
            <input name="confirmation" type={passwordVisible ? 'text' : 'password'} minLength={12} autoComplete="new-password" required />
          </div>
        </label>
        <p className="password-rule">12 caractères minimum, avec majuscule, minuscule, chiffre et symbole.</p>
        <button className="primary-button" type="submit" disabled={loading || !token}>{loading ? 'Validation...' : 'Réinitialiser le mot de passe'}</button>
      </form>
    </PublicFrame>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<InitOrLogin />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/app/*" element={<ProtectedRoute />} />
      <Route path="*" element={<Navigate to={sessionStorage.getItem('sebsal-access') ? '/app' : '/login'} replace />} />
    </Routes>
  )
}

function ProtectedRoute() {
  return sessionStorage.getItem('sebsal-access') ? <Workspace /> : <Navigate to="/login" replace />
}
