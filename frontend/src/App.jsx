import { useEffect, useState } from 'react'
import Sidebar from './components/Sidebar.jsx'
import Topbar from './components/Topbar.jsx'
import PersonDialog from './components/PersonDialog.jsx'
import UserDialog from './components/UserDialog.jsx'
import ResetPasswordDialog from './components/ResetPasswordDialog.jsx'
import Login from './pages/Login.jsx'
import ForgotPassword from './pages/ForgotPassword.jsx'
import PasswordChange from './pages/PasswordChange.jsx'
import Dashboard from './pages/Dashboard.jsx'
import ImportPeople from './pages/ImportPeople.jsx'
import UserAccess from './pages/UserAccess.jsx'
import EmployeeDetails from './pages/EmployeeDetails.jsx'
import AuditLogs from './pages/AuditLogs.jsx'
import { authService } from './services/authService.js'
import { peopleService } from './services/peopleService.js'
import { userService } from './services/userService.js'

const PEOPLE_PAGES = ['Overview', 'People records']

function App() {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)
  const [authScreen, setAuthScreen] = useState('login')
  const [active, setActive] = useState('Overview')
  const [people, setPeople] = useState([])
  const [users, setUsers] = useState([])
  const [employeeData, setEmployeeData] = useState(null)
  const [logs, setLogs] = useState([])
  const [query, setQuery] = useState('')
  const [appError, setAppError] = useState('')
  const [personDialog, setPersonDialog] = useState(undefined)
  const [userDialog, setUserDialog] = useState(false)
  const [resetTarget, setResetTarget] = useState(null)

  const canManage = Boolean(user) && ['manager', 'super_admin'].includes(user.role)
  const isAdmin = Boolean(user) && user.role === 'super_admin'

  useEffect(() => {
    let alive = true
    authService.me()
      .then(data => { if (alive) setUser(data.user) })
      .catch(() => {})
      .finally(() => { if (alive) setChecking(false) })
    return () => { alive = false }
  }, [])

  useEffect(() => {
    if (!user || user.must_change_password) return
    loadPeople()
  }, [user])

  useEffect(() => {
    if (!user || user.must_change_password) return
    if (active === 'User access') loadUsers()
    if (active === 'Employee details') loadEmployees()
    if (active === 'Audit history') loadAudit()
  }, [active, user])

  function handleError(err) {
    if (err?.status === 401) {
      setUser(null)
      return
    }
    if (err?.code === 'PASSWORD_CHANGE_REQUIRED') {
      setUser(previous => previous ? { ...previous, must_change_password: true } : previous)
      return
    }
    setAppError(err?.message || 'Something went wrong.')
  }

  async function loadPeople() {
    try { setPeople(await peopleService.list()) } catch (err) { handleError(err) }
  }

  async function loadUsers() {
    try { setUsers(await userService.list()) } catch (err) { handleError(err) }
  }

  async function loadEmployees() {
    try { setEmployeeData(await userService.employeeDetails()) } catch (err) { handleError(err) }
  }

  async function loadAudit() {
    try { setLogs((await userService.audit()).logs) } catch (err) { handleError(err) }
  }

  async function handleLogin(credentials) {
    const data = await authService.login(credentials)
    setUser(data.user)
    setActive('Overview')
    setAppError('')
  }

  async function handleLogout() {
    try { await authService.logout() } catch { /* session may already be gone */ }
    setUser(null)
    setPeople([])
    setUsers([])
    setEmployeeData(null)
    setLogs([])
    setQuery('')
    setActive('Overview')
    setAuthScreen('login')
  }

  async function handleChangePassword(payload) {
    const result = await authService.changePassword(payload)
    setUser(previous => previous ? { ...previous, must_change_password: false } : previous)
    return result
  }

  async function savePerson(form) {
    try {
      if (form.id) await peopleService.update(form)
      else await peopleService.create(form)
      setPersonDialog(undefined)
      await loadPeople()
    } catch (err) {
      handleError(err)
      throw err
    }
  }

  async function deletePerson(id) {
    if (!window.confirm('Delete this record permanently?')) return
    try {
      await peopleService.remove(id)
      await loadPeople()
    } catch (err) {
      handleError(err)
    }
  }

  async function createUser(payload) {
    await userService.create(payload)
    setUserDialog(false)
    await loadUsers()
  }

  async function toggleUser(id) {
    try {
      await userService.toggle(id)
      await loadUsers()
    } catch (err) {
      handleError(err)
    }
  }

  async function resetPassword(id, password) {
    await userService.resetPassword(id, password)
    await loadUsers()
  }

  function navigate(label) {
    setActive(label)
    setAppError('')
  }

  function renderPage() {
    if (PEOPLE_PAGES.includes(active)) {
      return <Dashboard
        people={people}
        query={query}
        canManage={canManage}
        onAdd={() => setPersonDialog(null)}
        onEdit={canManage ? person => setPersonDialog(person) : undefined}
        onDelete={isAdmin ? deletePerson : undefined}
      />
    }
    if (active === 'Import CSV') return <ImportPeople onImported={loadPeople} />
    if (active === 'User access') return <UserAccess
      users={users}
      currentUserId={user.id}
      onAdd={() => setUserDialog(true)}
      onToggle={toggleUser}
      onReset={setResetTarget}
    />
    if (active === 'Employee details') return <EmployeeDetails data={employeeData} />
    if (active === 'Audit history') return <AuditLogs logs={logs} />
    if (active === 'Change password') return <PasswordChange onSubmit={handleChangePassword} />
    return <Dashboard people={people} query={query} canManage={canManage} onAdd={() => setPersonDialog(null)} onEdit={canManage ? person => setPersonDialog(person) : undefined} onDelete={isAdmin ? deletePerson : undefined} />
  }

  if (checking) {
    return <main className="auth-page"><p className="muted">Loading secure workspace…</p></main>
  }

  if (!user) {
    if (authScreen === 'forgot') {
      return <ForgotPassword onRequest={authService.requestReset} onBack={() => setAuthScreen('login')} />
    }
    return <Login onLogin={handleLogin} onForgot={() => setAuthScreen('forgot')} />
  }

  if (user.must_change_password) {
    return <div className="app-shell">
      <main className="page-content">
        <PasswordChange onSubmit={handleChangePassword} required />
        <div className="dashboard-footnote">
          <button className="text-button" onClick={handleLogout}>Sign out</button>
        </div>
      </main>
    </div>
  }

  return <div className="app-shell">
    <Sidebar active={active} user={user} onNavigate={navigate} onLogout={handleLogout} />
    <div className="main-area">
      <Topbar
        title={active}
        query={query}
        onQueryChange={setQuery}
        onAdd={() => setPersonDialog(null)}
        canAdd={canManage && PEOPLE_PAGES.includes(active)}
      />
      <main className="page-content">
        {appError && <div className="app-error" role="alert">{appError}<button onClick={() => setAppError('')} aria-label="Dismiss">×</button></div>}
        {renderPage()}
      </main>
    </div>
    {personDialog !== undefined && <PersonDialog person={personDialog} onClose={() => setPersonDialog(undefined)} onSave={savePerson} />}
    {userDialog && <UserDialog onClose={() => setUserDialog(false)} onSave={createUser} />}
    {resetTarget && <ResetPasswordDialog user={resetTarget} onClose={() => setResetTarget(null)} onSave={resetPassword} />}
  </div>
}

export default App
