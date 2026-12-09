import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Building2, CalendarDays, CheckCircle2, ChevronRight, CircleDollarSign, Edit3, HardHat, MapPin, Package, Plus, Settings, Star, Truck, Users, X, Save, ClipboardList, AlertTriangle, RefreshCw, UserRound, ShieldCheck, FileText, Search, Check, Ban, RotateCcw, Eye, Pencil, Trash2, Download, Upload, Wallet, Receipt, Clock, Wrench, Boxes, Layers, Warehouse, UserCheck, UserX, Info, Lock, KeyRound } from 'lucide-react';
import { api, unwrap, nice } from '../lib/api';
import { hasPermission } from '../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section, FormButton } from '../components/WorkspaceUI';
import { useModuleState } from '../components/WorkspaceUI';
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
export default function AuditPage({ root = 'audit', routeIds = [], routeStack = null, token, user, search, onNavigate }) {
 const { current, open, back, modal, setModal, toast, notify } = useModuleState(root, routeIds, routeStack, onNavigate);
 const content = <AuditHome token={token} user={user} search={search} />;
 return <>{content}{toast && <div className="biz-toast" role="alert" aria-live="assertive">{toast}</div>}</>;
}