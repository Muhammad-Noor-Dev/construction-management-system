import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Building2, CalendarDays, CheckCircle2, ChevronRight, CircleDollarSign, Edit3, HardHat, MapPin, Package, Plus, Settings, Star, Truck, Users, X, Save, ClipboardList, AlertTriangle, RefreshCw, UserRound, ShieldCheck, FileText, Search, Check, Ban, RotateCcw, Eye, Pencil, Trash2, Download, Upload, Wallet, Receipt, Clock, Wrench, Boxes, Layers, Warehouse, UserCheck, UserX, Info, Lock, KeyRound } from 'lucide-react';
import { api, unwrap, nice } from '../lib/api';
import { hasPermission } from '../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section } from '../components/WorkspaceUI';
import { useModuleState } from '../components/WorkspaceUI';
import { ContractorForm, RatingForm } from './ContractorsForms';
import { ContractorAssignmentForm } from './ProjectsForms';
import { ContractorPaymentForm } from './FinanceForms';
export function ContractorsHome({ token, user, search, open, setModal }) {
  const [viewMode, setViewMode] = useState('grid');
  const { rows, loading, error, reload } = useRows('/contractors', token);
  const list = rows.filter(x => JSON.stringify(x).toLowerCase().includes(search.toLowerCase()));
  return <div className="page biz-page">
    <WorkspaceHeader eyebrow="CONTRACTOR MANAGEMENT" title="Contractors" action={<div className="head-actions"><ViewToggle value={viewMode} onChange={setViewMode} />{hasPermission(user, 'contractors', 'write') && <button className="primary" onClick={() => setModal({ type: 'contractor', reload })}>
      <Plus size={16} /> New contractor</button>}</div>}>
      <p className="muted">Open a contractor once. Their assignments, payable amount, payments, ratings and activity are inside the profile.</p>
    </WorkspaceHeader>{error && <div className="error">{error}</div>}{loading ? <div className="loading">Loading contractors…</div> : <div className={viewMode === 'grid' ? 'biz-grid' : 'biz-list'}>{list.map(c => <Card key={c.id} icon={HardHat} title={c.name} subtitle={c.specialization || 'General contractor'} meta={[c.phone || 'No phone', c.email || 'No email']} onClick={() => open('contractor', c.id)} actions={hasPermission(user, 'contractors', 'write') ? <button className="secondary small-btn" onClick={() => setModal({ type: 'contractor', contractor: c, reload })}>Edit</button> : null} />)}</div>}{!loading && !list.length && <div className="inline-empty">No contractors found.</div>}</div>
}

export function ContractorDetail({ token, user, id, back, open, setModal, notify }) {
  const [assignmentViewMode, setAssignmentViewMode] = useState('grid');
  const statementState = useRows(`/completion/contractors/${id}/statement`, token);
  const c = statementState.data?.id ? statementState.data : null;
  const projects = useRows('/projects', token).rows;
  const contractorPaymentsState = useRows('/contractor-payments', token);
  const contractorPayments = contractorPaymentsState.rows.filter(payment => Number(payment.contractor_id) === Number(id));
  const ratingsState = useRows('/contractor-ratings', token);
  const ratings = ratingsState.rows.filter(rating => Number(rating.contractor_id) === Number(id));
  const canPay = hasPermission(user, 'contractor-payments', 'write');
  const canAssign = hasPermission(user, 'project-contractors', 'write');
  return <div className="page biz-page">
    <WorkspaceHeader back={back} eyebrow="CONTRACTOR PROFILE" title={c?.name || 'Contractor'} action={hasPermission(user, 'contractors', 'write') && c && <button className="secondary" onClick={() => setModal({ type: 'contractor', contractor: c, reload: statementState.reload })}><Edit3 size={15}/> Edit contractor</button>}>
      <p className="muted">Assignments, finance and ratings are organized separately.</p>
    </WorkspaceHeader>
    <div className="stats-grid biz-stats">
      <Stat label="Total payable" value={money(c?.total_payable)} />
      <Stat label="Paid" value={money(c?.total_paid)} tone="success" />
      <Stat label="Outstanding" value={money(c?.outstanding)} tone={Number(c?.outstanding) > 0 ? 'danger' : 'success'} />
      <Stat label="Specialization" value={c?.specialization || '—'} />
    </div>
    <Section title="Assignments" eyebrow="PROJECT / SITE" action={<div className="head-actions"><ViewToggle value={assignmentViewMode} onChange={setAssignmentViewMode} />{canAssign && <button className="secondary small-btn" onClick={() => setModal({ type: 'contractorAssignment', contractorId: id, projects, reload: statementState.reload, token, notify })}>
      <Plus size={14} /> Assign</button>}</div>}>{(c?.assignments || []).length ? <div className={assignmentViewMode === 'grid' ? 'biz-grid compact-grid' : 'biz-list'}>{c.assignments.map(a => <Card key={a.id} icon={MapPin} title={a.site_name} subtitle={a.project_name} meta={[money(a.payable_amount), 'start ' + a.start_date]} onClick={() => open('project', a.project_id)} />)}</div> : <div className="inline-empty">No assignments yet.</div>}</Section>
    <Section title="Ratings" eyebrow="PERFORMANCE" action={canAssign && <button className="secondary small-btn" onClick={() => setModal({ type: 'rating', contractorId: id, projects, token, notify, onSaved: ratingsState.reload })}>
      <Star size={14} /> Rate contractor</button>}>
      {ratings.length ? <div className="biz-table"><table><thead><tr><th>Project</th><th>Rating</th><th>Comment</th><th>Date</th></tr></thead><tbody>{ratings.map(rating=><tr key={rating.id}><td>{rating.project_name || projects.find(p=>Number(p.id)===Number(rating.project_id))?.name || '—'}</td><td>{rating.rating} / 5</td><td>{rating.comment || '—'}</td><td>{String(rating.created_at || '').slice(0,10) || '—'}</td></tr>)}</tbody></table></div> : <div className="inline-empty">No ratings recorded yet. Rate the contractor against a project assignment.</div>}
    </Section>
    <Section title="Payments" eyebrow="ACCOUNT" action={canPay && <button className="secondary small-btn" onClick={() => setModal({ type: 'contractorPayment', contractorId: id, assignment: null, projects, token, notify, onPaid: async () => { await statementState.reload(); await contractorPaymentsState.reload(); } })}>
      <CircleDollarSign size={14} /> Record payment</button>}>
      {contractorPayments.length ? <div className="biz-table"><table><thead><tr><th>Date</th><th>Project</th><th>Amount</th><th>Method</th><th>Reference</th></tr></thead><tbody>{contractorPayments.map(payment=><tr key={payment.id}><td>{String(payment.payment_date || payment.paymentDate || '').slice(0,10) || '—'}</td><td>{payment.project_name || projects.find(p=>Number(p.id)===Number(payment.project_id))?.name || '—'}</td><td>{money(payment.amount)}</td><td>{payment.payment_method || payment.paymentMethod || '—'}</td><td>{payment.reference || '—'}</td></tr>)}</tbody></table></div> : <div className="inline-empty">No contractor payments recorded yet.</div>}
    </Section>
  </div>
}

export default function ContractorsPage({ root = 'contractors', routeIds = [], routeStack = null, token, user, search, onNavigate }) {
  const { current, open, back, modal, setModal, toast, notify } = useModuleState(root, routeIds, routeStack, onNavigate);
  const common = { token, user, search, open, back, modal, setModal, notify, root, onNavigate };
  let content = current.type === 'contractor' ? <ContractorDetail {...common} id={current.id} /> : <ContractorsHome {...common} />;
  const close = () => setModal(null);
  return <>{content}
    {modal?.type === 'contractor' && <ContractorForm modal={modal} close={close} token={token} notify={notify} />}
    {modal?.type === 'rating' && <RatingForm modal={modal} close={close} token={token} notify={notify} />}
    {modal?.type === 'contractorAssignment' && <ContractorAssignmentForm modal={modal} close={close} token={token} notify={notify} />}
    {modal?.type === 'contractorPayment' && <ContractorPaymentForm modal={modal} close={close} token={token} notify={notify} />}
    {toast && <div className="biz-toast" role="alert" aria-live="assertive">{toast}</div>}
  </>;
}
