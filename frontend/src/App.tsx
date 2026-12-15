import { Moon, Sun, LayoutDashboard, Users, ShieldCheck, BriefcaseBusiness, ListTodo, CalendarDays, MessageSquare, Bell, FileSignature, History, Settings, LogOut, Menu, X } from 'lucide-react'
import { FormEvent, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import logo from './assets/logo.jpeg'

const API = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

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
  const navigate = useNavigate()

  useEffect(() => {
    fetch(`${API}/auth/init-status`).then((response) => {
      if (!response.ok) throw new Error('Backend indisponible')
      return response.json()
    }).then(setStatus).catch((reason: Error) => setError(reason.message))
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError('')
    const form = new FormData(event.currentTarget)
    const body = status?.requiresInitialization
      ? Object.fromEntries(form.entries())
      : { email: form.get('email'), password: form.get('password') }

    try {
      const response = await fetch(`${API}/auth/${status?.requiresInitialization ? 'initialize-super-admin' : 'login'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await response.json()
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
            <label>Mot de passe<input name="password" type="password" required minLength={12} /></label>
            <p className="password-rule">12 caractères minimum, avec majuscule, minuscule, chiffre et symbole.</p>
          </>
        ) : (
          <>
            <label>Adresse e-mail<input name="email" type="email" required /></label>
            <label>Mot de passe<input name="password" type="password" required /></label>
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
  return (
    <main className="content">
      <div className="page-heading"><div><p className="eyebrow">Vue organisationnelle</p><h1>Tableau de bord</h1></div></div>
      <section className="metric-grid">
        <Metric label="Membres" value="—" />
        <Metric label="Projets actifs" value="—" />
        <Metric label="Tâches en retard" value="—" />
        <Metric label="Prochaines réunions" value="—" />
      </section>
      <section className="content-panel"><h2>Activité récente</h2><div className="empty-state">Aucune activité à afficher. Les données seront chargées depuis PostgreSQL.</div></section>
    </main>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return <article className="metric"><span>{label}</span><strong>{value}</strong></article>
}

function ModulePage({ title }: { title: string }) {
  return (
    <main className="content">
      <div className="page-heading"><div><p className="eyebrow">Espace membres</p><h1>{title}</h1></div><button className="primary-button compact" type="button" disabled>Créer</button></div>
      <section className="content-panel"><div className="empty-state">Ce module est prêt à être alimenté par l’API privée. Aucune donnée fictive n’est affichée.</div></section>
    </main>
  )
}

export default function App() {
  const access = sessionStorage.getItem('sebsal-access')
  return (
    <Routes>
      <Route path="/login" element={<InitOrLogin />} />
      <Route path="/app/*" element={access ? <Workspace /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to={access ? '/app' : '/login'} replace />} />
    </Routes>
  )
}
