import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Building2, CalendarDays, CheckCircle2, ChevronRight, CircleDollarSign, Edit3, HardHat, MapPin, Package, Plus, Settings, Star, Truck, Users, X, Save, ClipboardList, AlertTriangle, RefreshCw, UserRound, ShieldCheck, FileText, Search, Check, Ban, RotateCcw, Eye, Pencil, Trash2, Download, Upload, Wallet, Receipt, Clock, Wrench, Boxes, Layers, Warehouse, UserCheck, UserX, Info, Lock, KeyRound } from 'lucide-react';
import { api, unwrap, nice } from '../lib/api';
import { hasPermission } from '../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section } from '../components/WorkspaceUI';
import { useModuleState } from '../components/WorkspaceUI';
import { MaterialRequestForm } from './RequestsForms';
export function MaterialRequestsHome({ token, user, notify }) {
  const requests = useRows('/material-issuance-requests', token);
  const itemsState = useRows('/material-issuance-items', token);
  const [viewMode, setViewMode] = useState('list');
  const [busy, setBusy] = useState(null);
  const canApprove = user?.role === 'Admin' || user?.role === 'Store Manager';
  const items = itemsState.rows;
  async function review(request, action) {
    const reason = action === 'reject' ? window.prompt('Enter a reason for rejecting this material request:') : '';
    if (action === 'reject' && !reason?.trim()) return;
    setBusy(request.id);
    try {
      if (action === 'approve') await api(`/completion/issuances/${request.id}/approve`, { method: 'POST', token });
      else await api(`/completion/issuances/${request.id}/reject`, { method: 'POST', token, body: { rejectionReason: reason.trim() } });
      await Promise.all([requests.reload(), itemsState.reload()]);
      notify(action === 'approve' ? 'Material request approved and stock issued.' : 'Material request rejected. Stock was not changed.');
    } catch (e) { notify(`Request #${request.id} was not ${action === 'approve' ? 'approved' : 'rejected'}: ${e.message}`); }
    finally { setBusy(null); }
  }
  async function submitDraft(request) {
    setBusy(request.id);
    try {
      await api(`/material-issuance-requests/${request.id}/submit`, { method: 'PATCH', token });
      await Promise.all([requests.reload(), itemsState.reload()]);
      notify(`Request #${request.id} passed the stock check and was submitted for approval.`);
    } catch (e) {
      notify(`Request #${request.id} remains Draft: ${e.message}`);
    } finally { setBusy(null); }
  }
  const all = requests.rows;
  return <div className="page biz-page"><WorkspaceHeader eyebrow="INVENTORY WORKFLOW" title="Material requests" action={<div className="head-actions"><ViewToggle value={viewMode} onChange={setViewMode}/><button className="secondary" onClick={() => Promise.all([requests.reload(),itemsState.reload()])}>Refresh</button></div>}><p className="muted">New requests remain Draft while items are added. Submission checks warehouse availability before placing the request in the Pending approval queue. Approval checks stock again, deducts it, and records the site issue; rejection leaves stock unchanged.</p></WorkspaceHeader>
    {(requests.error || itemsState.error) && <div className="error">{requests.error || itemsState.error}</div>}
    {requests.loading || itemsState.loading ? <div className="loading">Loading material requests…</div> : all.length ? <div className={viewMode === 'grid' ? 'biz-grid' : 'biz-list'}>{all.map(r=>{const lines=items.filter(x=>Number(x.request_id)===Number(r.id));return <Card key={r.id} icon={Package} title={`Request #${r.id}`} subtitle={`${r.site_name || `Site #${r.site_id}`} · ${r.warehouse_name || `Warehouse #${r.warehouse_id}`}`} meta={[r.status || 'Pending', `Requested by ${r.requester_name || 'staff'}`, ...lines.map(x=>`${x.item_name}: ${x.quantity} ${x.item_unit || 'units'}`), ...(r.rejection_reason ? [`Reason: ${r.rejection_reason}`] : [])]} actions={canApprove && r.status === 'Pending' ? <div className="action-row"><button className="secondary small-btn" disabled={busy===r.id} onClick={()=>review(r,'reject')}>Reject</button><button className="primary small-btn" disabled={busy===r.id || !lines.length} onClick={()=>review(r,'approve')}>{busy===r.id?'Processing…':'Approve & issue'}</button></div> : user?.role === 'Supervisor' && r.status === 'Draft' ? <button className="primary small-btn" disabled={busy===r.id || !lines.length} onClick={()=>submitDraft(r)}>{busy===r.id?'Checking stock…':'Submit for approval'}</button> : null}/>})}</div> : <div className="inline-empty">No material requests have been submitted yet. Create a request from a project site.</div>}
  </div>;
}

export default function IssuancesPage({ root = 'issuances', routeIds = [], routeStack = null, token, user, search, onNavigate }) {
  const { current, open, back, modal, setModal, toast, notify } = useModuleState(root, routeIds, routeStack, onNavigate);
  const common = { token, user, search, open, back, modal, setModal, notify, root, onNavigate };
  let content = <MaterialRequestsHome {...common} />;
  const close = () => setModal(null);
  return <>{content}
    {modal?.type === 'materialRequest' && <MaterialRequestForm modal={modal} close={close} token={token} notify={notify} />}
    {toast && <div className="biz-toast" role="alert" aria-live="assertive">{toast}</div>}
  </>;
}
