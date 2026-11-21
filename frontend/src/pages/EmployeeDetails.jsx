import { useMemo, useState } from 'react'
import { Activity, LogIn, ShieldAlert } from 'lucide-react'

const LOGIN_ACTIONS = new Set(['LOGIN'])
const FAILED_ACTIONS = new Set(['LOGIN_FAILED'])

function parseDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function dayKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

function formatDateTime(value) {
  const date = parseDate(value)
  if (!date) return value || '—'
  return date.toLocaleString(undefined, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export default function EmployeeDetails({ data }) {
  const employees = data?.employees || []
  const events = data?.events || []
  const [selected, setSelected] = useState('all')
  const [range, setRange] = useState(14)

  const employeesWithLogin = useMemo(
    () => employees.filter(employee => employee.last_login),
    [employees],
  )

  const scopedEvents = useMemo(() => {
    if (selected === 'all') return events
    return events.filter(event => event.username === selected)
  }, [events, selected])

  const days = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return Array.from({ length: range }, (_, index) => {
      const date = new Date(today)
      date.setDate(today.getDate() - (range - 1 - index))
      return { date, key: dayKey(date) }
    })
  }, [range])

  const chart = useMemo(() => {
    const counts = Object.fromEntries(days.map(day => [day.key, 0]))
    scopedEvents.forEach(event => {
      if (!LOGIN_ACTIONS.has(event.action)) return
      const date = parseDate(event.created_at)
      if (!date) return
      const key = dayKey(date)
      if (key in counts) counts[key] += 1
    })
    const values = days.map(day => counts[day.key])
    const max = Math.max(1, ...values)
    return { values, max }
  }, [days, scopedEvents])

  const totalLogins = chart.values.reduce((sum, value) => sum + value, 0)
  const failedAttempts = scopedEvents.filter(event => FAILED_ACTIONS.has(event.action)).length
  const lastActivity = scopedEvents[0]

  return <>
    <section className="welcome-row"><div><div className="eyebrow">ADMINISTRATION</div><h1>Employee details</h1><p>Account information and authentication activity. Passwords are never exposed.</p></div></section>

    <section className="directory-card"><div className="directory-heading"><div><h2>Accounts</h2><p>Roles, account status, last sign-in, and password status.</p></div></div><div className="table-scroll"><table className="people-table"><thead><tr><th>Login ID</th><th>Role</th><th>Status</th><th>Created</th><th>Last login</th><th>Password state</th></tr></thead><tbody>{employees.map(employee => <tr key={employee.id}><td>{employee.username}</td><td>{employee.role.replace('_', ' ')}</td><td>{employee.active ? 'Active' : 'Inactive'}</td><td>{employee.created_at}</td><td>{employee.last_login ? formatDateTime(employee.last_login) : 'Never'}</td><td>{employee.must_change_password ? 'Change required' : employee.password_updated_at || 'Current'}</td></tr>)}{!employees.length && <tr><td colSpan="6" className="empty-state">No accounts found.</td></tr>}</tbody></table></div></section>

    <section className="directory-card activity-card">
      <div className="directory-heading">
        <div><div className="title-line"><h2>Sign-in activity</h2><span className="count-pill">{employeesWithLogin.length} signed in</span></div><p>Time chart and activity for accounts that have signed in.</p></div>
        <div className="activity-toolbar">
          <label className="select-wrap"><span>Account</span><select value={selected} onChange={event => setSelected(event.target.value)}><option value="all">All signed-in accounts</option>{employeesWithLogin.map(employee => <option key={employee.id} value={employee.username}>{employee.username}</option>)}</select></label>
          <label className="select-wrap"><span>Range</span><select value={range} onChange={event => setRange(Number(event.target.value))}><option value="7">7 days</option><option value="14">14 days</option><option value="30">30 days</option></select></label>
        </div>
      </div>

      {employeesWithLogin.length === 0
        ? <div className="activity-empty"><Activity size={20} /><b>No sign-ins recorded yet</b><small>This chart fills in once an account signs in successfully.</small></div>
        : <>
          <div className="activity-stats">
            <article className="activity-stat"><span className="activity-icon blue"><LogIn size={16} /></span><span><small>Successful sign-ins</small><strong>{totalLogins}</strong></span></article>
            <article className="activity-stat"><span className="activity-icon red"><ShieldAlert size={16} /></span><span><small>Failed attempts</small><strong>{failedAttempts}</strong></span></article>
            <article className="activity-stat"><span className="activity-icon green"><Activity size={16} /></span><span><small>Last activity</small><strong className="activity-last">{lastActivity ? formatDateTime(lastActivity.created_at) : '—'}</strong></span></article>
          </div>

          <div className="login-chart" role="img" aria-label={`Successful sign-ins over the last ${range} days`}>
            <div className="chart-bars">
              {days.map((day, index) => {
                const value = chart.values[index]
                const height = value ? Math.max(8, Math.round((value / chart.max) * 128)) : 3
                return <div className="chart-bar" key={day.key} title={`${day.date.toLocaleDateString(undefined, { day: '2-digit', month: 'short' })}: ${value} sign-in${value === 1 ? '' : 's'}`}>
                  <span className="chart-value">{value || ''}</span>
                  <i className={value ? '' : 'is-empty'} style={{ height: `${height}px` }} />
                </div>
              })}
            </div>
            <div className="chart-labels">
              {days.map(day => <span key={day.key}>{day.date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>)}
            </div>
            <div className="chart-legend"><span className="legend-swatch" /> Successful sign-ins per day</div>
          </div>

          <div className="activity-list">
            <div className="activity-list-heading"><h3>Activity log</h3><span>{scopedEvents.length} recent event{scopedEvents.length === 1 ? '' : 's'}</span></div>
            <div className="table-scroll"><table className="people-table"><thead><tr><th>Date/time</th><th>Account</th><th>Activity</th><th>IP address</th></tr></thead><tbody>{scopedEvents.map((event, index) => <tr key={`${event.created_at}-${index}`}><td>{formatDateTime(event.created_at)}</td><td>{event.username}</td><td><span className={`activity-badge ${FAILED_ACTIONS.has(event.action) ? 'failed' : LOGIN_ACTIONS.has(event.action) ? 'login' : 'neutral'}`}>{event.label}</span></td><td>{event.ip_address || '—'}</td></tr>)}{!scopedEvents.length && <tr><td colSpan="4" className="empty-state">No activity recorded for this account in the recent log.</td></tr>}</tbody></table></div>
          </div>
        </>}
    </section>
  </>
}
