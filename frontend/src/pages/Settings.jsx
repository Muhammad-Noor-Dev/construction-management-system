import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Building2, CalendarDays, CheckCircle2, ChevronRight, CircleDollarSign, Edit3, HardHat, MapPin, Package, Plus, Settings, Star, Truck, Users, X, Save, ClipboardList, AlertTriangle, RefreshCw, UserRound, ShieldCheck, FileText, Search, Check, Ban, RotateCcw, Eye, Pencil, Trash2, Download, Upload, Wallet, Receipt, Clock, Wrench, Boxes, Layers, Warehouse, UserCheck, UserX, Info, Lock, KeyRound } from 'lucide-react';
import { api, unwrap, nice } from '../lib/api';
import { hasPermission } from '../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section, FormButton } from '../components/WorkspaceUI';
import { useModuleState } from '../components/WorkspaceUI';
import { UserAccountForm } from './AdminForms';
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

export function GlobalLowStockThreshold({ token, notify, onSaved }) {
  const [value, setValue] = useState('0');
  const [exists, setExists] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const result = unwrap(await api('/system-settings/key/global_low_stock_threshold', { token }));
        if (live && result) {
          setValue(String(result.setting_value ?? '0'));
          setExists(true);
        }
      } catch (e) {
        if (live && !/404|not found/i.test(e.message || '')) setLoadError(e.message || 'Unable to load setting.');
      } finally { if (live) setLoading(false); }
    })();
    return () => { live = false; };
  }, [token]);
  const save = async () => {
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < 0) {
      notify('Enter a whole number greater than or equal to zero.');
      return;
    }
    setSaving(true);
    try {
      const body = {
        setting_key: 'global_low_stock_threshold',
        setting_value: String(parsed),
        description: 'Global minimum stock level used for low-stock alerts. The higher of this value and an item’s own threshold is applied.'
      };
      await api(exists
        ? '/system-settings/key/global_low_stock_threshold'
        : '/system-settings', {
        method: exists ? 'PUT' : 'POST', token, body
      });
      setExists(true);
      await onSaved?.();
      notify('Global low-stock threshold saved. Dashboard low-stock alerts will use it immediately.');
    } catch (e) { notify(`Threshold was not saved: ${e.message}`); }
    finally { setSaving(false); }
  };
  return <section className="panel" style={{ marginBottom: 20 }}>
    <div className="panel-head"><div><span className="eyebrow">INVENTORY CONFIGURATION</span><h3>Global low-stock threshold</h3><p className="muted">A system-wide minimum alert level. Each item keeps its own threshold; the system uses whichever threshold is higher.</p></div></div>
    {loadError && <div className="error">Could not load the current threshold: {loadError}</div>}
    <div className="form-grid">
      <Field label="Global minimum quantity (0 disables the global override)">
        <input type="number" min="0" step="1" value={value} disabled={loading || saving} onChange={e => setValue(e.target.value)} />
      </Field>
      <div className="modal-actions"><FormButton primary onClick={save}>{saving ? 'Saving…' : 'Save threshold'}</FormButton></div>
    </div>
  </section>;
}

export function SettingsHome({ token, user, search, setModal, notify }) {
  const state = useRows('/system-settings', token);
  const filtered = state.rows.filter(row => row.setting_key !== 'global_low_stock_threshold' && JSON.stringify(row).toLowerCase().includes(String(search || '').toLowerCase()));
  if (!hasPermission(user, 'settings', 'read')) return <div className="page biz-page"><div className="access-denied"><h2>Access restricted</h2><p>System settings are available to administrators only.</p></div></div>;
  return <div className="page biz-page">
    <WorkspaceHeader eyebrow="ADMINISTRATION" title="System Settings" action={<div className="head-actions"><button className="primary" onClick={() => setModal({ type: 'systemSetting', onSaved: state.reload })}><Plus size={16} /> Add setting</button><button className="secondary" onClick={state.reload}>Refresh</button></div>}>
      <p className="muted">Configure system-wide behaviour. Saved configuration is read by the backend when stock alerts are requested.</p>
    </WorkspaceHeader>
    <GlobalLowStockThreshold token={token} notify={notify} onSaved={state.reload} />
    {state.error && <div className="error">Could not load system settings: {state.error}</div>}
    {state.loading ? <div className="loading">Loading system settings…</div> : filtered.length ? <div className="biz-grid">{filtered.map(row => <Card key={row.id} icon={Settings} title={row.setting_key} subtitle={row.description || 'No description'} meta={[`Value: ${row.setting_value ?? ''}`, row.updated_by_name ? `Updated by: ${row.updated_by_name}` : 'Not yet attributed']} actions={<><button className="secondary small-btn" onClick={() => setModal({ type: 'systemSetting', setting: row, onSaved: state.reload })}>Edit</button><button className="secondary small-btn" onClick={async () => { if (!window.confirm('Delete this system setting?')) return; try { await api(`/system-settings/key/${encodeURIComponent(row.setting_key)}`, { method: 'DELETE', token }); await state.reload(); notify('System setting deleted.'); } catch (e) { notify(`Setting was not deleted: ${e.message}`); } }}>Delete</button></>} />)}</div> : <div className="inline-empty">No additional system settings have been configured.</div>}
  </div>;
}

export function SystemSettingForm({ modal, close, token, notify }) {
  const existing = modal.setting || {};
  const editing = Boolean(existing.id);
  const [f, setF] = useState({ key: existing.setting_key || '', value: existing.setting_value ?? '', description: existing.description || '' });
  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (!f.key.trim() || !f.value.trim()) { notify('Enter both a setting key and value.'); return; }
    setSaving(true);
    try {
      const body = { setting_key: f.key.trim(), setting_value: f.value, description: f.description.trim() || null };
      await api(editing ? `/system-settings/key/${encodeURIComponent(existing.setting_key)}` : '/system-settings', { method: editing ? 'PUT' : 'POST', token, body });
      await modal.onSaved?.(); close(); notify(editing ? 'System setting updated.' : 'System setting created.');
    } catch (e) { notify(`System setting was not saved: ${e.message}`); }
    finally { setSaving(false); }
  };
  return <Modal title={editing ? `Edit setting · ${existing.setting_key}` : 'Add system setting'} onClose={close} actions={<><FormButton onClick={close}>Cancel</FormButton><FormButton primary onClick={save}>{saving ? 'Saving…' : 'Save setting'}</FormButton></>}>
    <Field label="Setting key"><input value={f.key} disabled={editing} onChange={e => setF({ ...f, key: e.target.value })} placeholder="e.g. company_name" /></Field>
    <Field label="Setting value"><textarea value={f.value} onChange={e => setF({ ...f, value: e.target.value })} rows={3} /></Field>
    <Field label="Description"><textarea value={f.description} onChange={e => setF({ ...f, description: e.target.value })} rows={2} /></Field>
  </Modal>;
}

export function auditObject(value) {
  if (value == null || value === '') return null;
  if (typeof value === 'string') {
    try { return JSON.parse(value); } catch { return value; }
  }
  return value;
}

export function auditLabel(key) {
  return String(key).replace(/([A-Z])/g, ' $1').replaceAll('_', ' ').replace(/\s+/g, ' ').trim().replace(/^./, c => c.toUpperCase());
}

export function AuditDataSection({ title, value }) {
  const data = auditObject(value);
  if (data == null) return null;
  const entries = data && typeof data === 'object' && !Array.isArray(data) ? Object.entries(data) : [['Details', data]];
  return <section className="audit-data-section">
    <h4>{title}</h4>
    {entries.length ? <div className="audit-data-grid">{entries.map(([key, item]) => <div className="audit-data-item" key={key}>
      <span>{auditLabel(key)}</span>
      <strong>{item == null || item === '' ? '—' : typeof item === 'boolean' ? (item ? 'Yes' : 'No') : typeof item === 'object' ? <pre>{JSON.stringify(item, null, 2)}</pre> : String(item)}</strong>
    </div>)}</div> : <p className="audit-data-empty">No details recorded.</p>}
  </section>;
}

export function AuditHome({ token, user, search = '' }) {
  const [viewMode, setViewMode] = useState('list');
  const [selectedAudit, setSelectedAudit] = useState(null);
  const state = useRows('/audit-logs', token);
  const filtered = state.rows.filter(row => JSON.stringify(row).toLowerCase().includes(search.toLowerCase()));
  useEffect(() => {
    if (!selectedAudit) return;
    const root = document.documentElement;
    const body = document.body;
    const previousRootOverflow = root.style.overflow;
    const previousBodyOverflow = body.style.overflow;
    const previousRootOverscroll = root.style.overscrollBehavior;
    const previousBodyOverscroll = body.style.overscrollBehavior;
    const previousBodyPadding = body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - root.clientWidth;
    root.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    root.style.overscrollBehavior = 'none';
    body.style.overscrollBehavior = 'none';
    if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;
    const onKeyDown = event => { if (event.key === 'Escape') setSelectedAudit(null); };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      root.style.overflow = previousRootOverflow;
      body.style.overflow = previousBodyOverflow;
      root.style.overscrollBehavior = previousRootOverscroll;
      body.style.overscrollBehavior = previousBodyOverscroll;
      body.style.paddingRight = previousBodyPadding;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedAudit]);
  if (!hasPermission(user, 'audit', 'read')) return <div className="page biz-page"><div className="access-denied"><h2>Access restricted</h2><p>Audit logs are available to administrators only.</p></div></div>;
  return <div className="page biz-page">
    <WorkspaceHeader eyebrow="SECURITY & TRACEABILITY" title="Audit logs" action={<div className="head-actions"><div className="view-toggle" role="group" aria-label="Audit log layout"><button type="button" className={viewMode === 'list' ? 'active' : ''} onClick={() => setViewMode('list')}>Table</button><button type="button" className={viewMode === 'timeline' ? 'active' : ''} onClick={() => setViewMode('timeline')}>Timeline</button></div><button className="secondary" onClick={state.reload}>Refresh logs</button></div>}><p className="muted">A read-only activity trail for reviewing recorded system actions. Use search in the top bar to filter events.</p></WorkspaceHeader>
    {state.error && <div className="error">Could not load audit logs: {state.error}</div>}
    {state.loading ? <div className="loading">Loading audit logs…</div> : filtered.length ? (viewMode === 'list' ? <div className="biz-table"><table><thead><tr><th>Time</th><th>Action</th><th>User</th><th>Entity</th><th>Record</th><th>Details</th></tr></thead><tbody>{filtered.map((row,i)=><tr key={row.id || i}><td>{row.created_at ? new Date(row.created_at).toLocaleString() : row.timestamp || '—'}</td><td>{row.action || row.event_type || row.operation || 'System activity'}</td><td>{row.user_name || row.full_name || row.user_email || row.user_id || 'System'}</td><td>{row.entity_type || row.table_name || row.resource || '—'}</td><td>{row.entity_id || row.record_id || '—'}</td><td className="audit-details-cell"><span>{row.description || row.details || row.message || row.entity_name || 'Recorded system event'}</span>{(row.old_values != null || row.new_values != null || row.metadata != null) && <button type="button" className="audit-view-data" onClick={() => setSelectedAudit(row)}>View data</button>}</td></tr>)}</tbody></table></div> : <div className="audit-timeline">{filtered.map((row,i)=><article className="audit-event" key={row.id || i}><div className="audit-event-mark"/><div className="audit-event-main"><div className="audit-event-top"><strong>{row.action || row.event_type || row.operation || 'System activity'}</strong><time>{row.created_at ? new Date(row.created_at).toLocaleString() : row.timestamp || 'Time not recorded'}</time></div><p>{row.description || row.details || row.message || row.entity_name || row.table_name || 'Recorded system event'}</p><div className="audit-event-meta"><span>User: {row.user_name || row.full_name || row.user_email || row.user_id || 'System'}</span><span>Entity: {row.entity_type || row.table_name || row.resource || '—'}</span><span>Record: {row.entity_id || row.record_id || '—'}</span></div>{(row.old_values || row.new_values || row.metadata) && <button type="button" className="audit-view-data" onClick={() => setSelectedAudit(row)}>View data</button>}</div></article>)}</div>) : <div className="biz-empty">No audit events found for this search.</div>}
    {selectedAudit && <div className="modal-backdrop audit-data-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setSelectedAudit(null); }} onWheel={e => { if (!e.target.closest(".audit-data-content")) e.preventDefault(); }} onTouchMove={e => { if (!e.target.closest(".audit-data-content")) e.preventDefault(); }}>
      <div className="audit-data-modal" role="dialog" aria-modal="true" aria-labelledby="audit-data-title">
        <div className="audit-data-head">
          <div><span className="eyebrow">AUDIT LOG DETAILS</span><h3 id="audit-data-title">Recorded change</h3><p>Review the information captured for this activity.</p></div>
          <button type="button" className="icon-btn" aria-label="Close details" onClick={() => setSelectedAudit(null)}><X size={19}/></button>
        </div>
        <div className="audit-data-content">
          <div className="audit-data-summary">
            <div><span>Action</span><strong>{selectedAudit.action || selectedAudit.event_type || selectedAudit.operation || 'System activity'}</strong></div>
            <div><span>Entity</span><strong>{selectedAudit.entity_type || selectedAudit.table_name || selectedAudit.resource || '—'}</strong></div>
            <div><span>Record</span><strong>{selectedAudit.entity_id || selectedAudit.record_id || '—'}</strong></div>
            <div><span>Date & time</span><strong>{selectedAudit.created_at ? new Date(selectedAudit.created_at).toLocaleString() : selectedAudit.timestamp || 'Not recorded'}</strong></div>
          </div>
          <AuditDataSection title="Previous values" value={selectedAudit.old_values}/>
          <AuditDataSection title="New values" value={selectedAudit.new_values}/>
          <AuditDataSection title="Additional information" value={selectedAudit.metadata}/>
        </div>
        <div className="audit-data-footer"><button type="button" className="secondary" onClick={() => setSelectedAudit(null)}>Close</button></div>
      </div>
    </div>}
  </div>;
}

export default function AdminPage({ root = 'admin', routeIds = [], routeStack = null, token, user, search, onNavigate }) {
  const { current, open, back, modal, setModal, toast, notify } = useModuleState(root, routeIds, routeStack, onNavigate);
  const common = { token, user, search, open, back, modal, setModal, notify, root, onNavigate };
  let content = root === 'settings' ? <SettingsHome {...common} /> : root === 'audit' ? <AuditHome {...common} /> : <GenericHome {...common} title="Administration" icon={Users} endpoint="/users" />;
  const close = () => setModal(null);
  return <>{content}
    {modal?.type === 'userAccount' && <UserAccountForm modal={modal} close={close} token={token} notify={notify} />}
    {modal?.type === 'systemSetting' && <SystemSettingForm modal={modal} close={close} token={token} notify={notify} />}
    {toast && <div className="biz-toast" role="alert" aria-live="assertive">{toast}</div>}
  </>;
}
