import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Building2, CalendarDays, CheckCircle2, ChevronRight, CircleDollarSign, Edit3, HardHat, MapPin, Package, Plus, Settings, Star, Truck, Users, X, Save, ClipboardList, AlertTriangle, RefreshCw, UserRound, ShieldCheck, FileText, Search, Check, Ban, RotateCcw, Eye, Pencil, Trash2, Download, Upload, Wallet, Receipt, Clock, Wrench, Boxes, Layers, Warehouse, UserCheck, UserX, Info, Lock, KeyRound } from 'lucide-react';
import { api, unwrap, nice } from '../lib/api';
import { hasPermission } from '../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section, FormButton } from '../components/WorkspaceUI';
import { UserAccountForm } from './AdminForms';
import { useModuleState } from '../components/WorkspaceUI';
export function GenericHome({ token, user, title, icon: Icon, endpoint, setModal, notify, onNavigate }) {
  const { rows, loading, error, reload } = useRows(endpoint, token);
  const supervisorAssignments = useRows('/supervisor-site-assignments', token);
  const availableSites = useRows('/sites', token);
  const availableUsers = useRows('/users', token);
  const [selectedSupervisor, setSelectedSupervisor] = useState('');
  const [selectedSite, setSelectedSite] = useState('');
  const [savingSiteAccess, setSavingSiteAccess] = useState(false);
  const supervisors = availableUsers.rows.filter(r => (r.role_name || r.role) === 'Supervisor' && (r.is_active ?? r.isActive) !== false);
  async function assignSupervisorSite() {
    if (!selectedSupervisor || !selectedSite) { notify?.('Select a Supervisor and a site.'); return; }
    setSavingSiteAccess(true);
    try { await api('/supervisor-site-assignments', { method: 'POST', token, body: { supervisorUserId: Number(selectedSupervisor), siteId: Number(selectedSite) } }); setSelectedSupervisor(''); setSelectedSite(''); await supervisorAssignments.reload(); notify?.('Supervisor site access assigned.'); }
    catch (e) { notify?.(e.message); }
    finally { setSavingSiteAccess(false); }
  }
  async function removeSupervisorSite(id) {
    if (!window.confirm('Remove this Supervisor’s access to the site?')) return;
    try { await api(`/supervisor-site-assignments/${id}`, { method: 'DELETE', token }); await supervisorAssignments.reload(); notify?.('Supervisor site access removed.'); }
    catch (e) { notify?.(e.message); }
  }
  const activeAccounts = rows.filter(r => (r.is_active ?? r.isActive ?? true) !== false);
  const disabledAccounts = rows.filter(r => (r.is_active ?? r.isActive) === false);
  const accountCard = (r, inactive) => <Card key={r.id} icon={Icon} title={r.full_name || r.fullName || r.name || r.email} subtitle={r.role_name || r.role || r.email || ''} meta={[r.email || '', inactive ? 'Disabled — sign-in blocked' : 'Active']} actions={user?.role === 'Admin' && r.id ? <><button className="secondary small-btn" onClick={() => setModal?.({ type: 'userAccount', user: r, onCreated: reload })}>Edit account</button>{inactive ? <button className="primary small-btn" onClick={async () => { try { await api(`/users/${r.id}`, { method: 'PUT', token, body: { fullName: r.full_name || r.fullName, email: r.email, roleId: Number(r.role_id ?? r.roleId), isActive: true } }); await reload(); notify?.('Login reactivated successfully.'); } catch (e) { notify?.(`Account could not be activated: ${e.message}`); } }}>Activate</button> : (r.role_name || r.role) === 'Admin' ? <span className="muted">Protected Admin account</span> : <button className="secondary small-btn" onClick={async () => { try { await api(`/users/${r.id}`, { method: 'PUT', token, body: { fullName: r.full_name || r.fullName, email: r.email, roleId: Number(r.role_id ?? r.roleId), isActive: false } }); await reload(); notify?.('Login disabled and moved to Disabled accounts.'); } catch (e) { notify?.(`Account status was not changed: ${e.message}`); } }}>Disable login</button>}</> : null} />;
  return <div className="page biz-page">
    <WorkspaceHeader eyebrow="WORKSPACE" title={title} action={title === 'Administration' && <button className="secondary" onClick={() => onNavigate?.('audit', [])}>Open audit logs</button>}>
      <p className="muted">{title === 'Administration' ? 'Review, edit, enable, or disable existing login accounts. New staff logins are created from the workforce creation workflow.' : 'Manage this area through the connected records and existing backend workflows.'}</p>
    </WorkspaceHeader>
    {title === 'Administration' && <div className="account-callout"><b>Administration vs workforce</b><span>Employees are workforce records. System accounts are login identities with roles and permissions. Only give a login to staff who need to access the application, and assign the least-privileged role that fits their duties.</span></div>}
    {title === 'Administration' && <Section title="Supervisor site access" eyebrow="SITE RESPONSIBILITY" action={<button className="secondary small-btn" onClick={supervisorAssignments.reload}>Refresh assignments</button>}>
      <p className="muted">Assign each Supervisor only to the sites they are responsible for. They can then view the rosters for those sites.</p>
      <div className="form-grid">
        <Field label="Supervisor account"><select value={selectedSupervisor} onChange={e => setSelectedSupervisor(e.target.value)}><option value="">Select Supervisor</option>{supervisors.map(u => <option key={u.id} value={u.id}>{u.full_name || u.fullName} · {u.email}</option>)}</select></Field>
        <Field label="Site"><select value={selectedSite} onChange={e => setSelectedSite(e.target.value)}><option value="">Select site</option>{availableSites.rows.map(s => <option key={s.id} value={s.id}>{s.project_name} · {s.name}</option>)}</select></Field>
        <div className="full-field"><button className="primary" disabled={savingSiteAccess} onClick={assignSupervisorSite}>{savingSiteAccess ? 'Assigning…' : 'Assign site to Supervisor'}</button></div>
      </div>
      {supervisorAssignments.loading ? <div className="loading">Loading site access…</div> : supervisorAssignments.error ? <div className="error">{supervisorAssignments.error}</div> : supervisorAssignments.rows.length ? <div className="biz-table"><table><thead><tr><th>Supervisor</th><th>Project</th><th>Site</th><th>Action</th></tr></thead><tbody>{supervisorAssignments.rows.map(a => <tr key={a.id}><td>{a.supervisor_name}<br/><small>{a.supervisor_email}</small></td><td>{a.project_name}</td><td>{a.site_name}</td><td><button className="secondary small-btn" onClick={() => removeSupervisorSite(a.id)}>Remove access</button></td></tr>)}</tbody></table></div> : <div className="inline-empty">No Supervisor site assignments yet.</div>}
    </Section>}
    {error && <div className="error">{error}</div>}
    {loading ? <div className="loading">Loading…</div> : title === 'Administration' ? <>
      <Section title="Active accounts" eyebrow={`${activeAccounts.length} ACTIVE`}><div className="biz-grid">{activeAccounts.slice(0, 40).map(r => accountCard(r, false))}</div></Section>
      <Section title="Disabled accounts" eyebrow={`${disabledAccounts.length} DISABLED`}>{disabledAccounts.length ? <div className="biz-grid">{disabledAccounts.map(r => accountCard(r, true))}</div> : <div className="inline-empty">No disabled login accounts.</div>}</Section>
    </> : <div className="biz-grid">{rows.slice(0, 40).map((r, i) => <Card key={r.id || i} icon={Icon} title={r.name || r.full_name || r.status || `Record ${i + 1}`} subtitle={r.description || r.email || r.role_name || r.role || ''} meta={Object.entries(r).filter(([k]) => !['id', 'password_hash', 'password'].includes(k)).slice(0, 2).map(([k, v]) => `${k.replaceAll('_', ' ')}: ${nice(v)}`)} />)}</div>}
  </div>;
}
export default function UsersPage({ root = 'admin', routeIds = [], routeStack = null, token, user, search, onNavigate }) {
 const { current, open, back, modal, setModal, toast, notify } = useModuleState(root, routeIds, routeStack, onNavigate);
 const common = { token, user, search, open, back, modal, setModal, notify, root, onNavigate };
 const content = <GenericHome {...common} title="Administration" icon={Users} endpoint="/users" />;
 const close = () => setModal(null);
 return <>{content}
  {modal?.type === 'userAccount' && <UserAccountForm modal={modal} close={close} token={token} notify={notify} />}
  {toast && <div className="biz-toast" role="alert" aria-live="assertive">{toast}</div>}
 </>;
}