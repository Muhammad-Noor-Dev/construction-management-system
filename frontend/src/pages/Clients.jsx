import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Building2, CalendarDays, CheckCircle2, ChevronRight, CircleDollarSign, Edit3, HardHat, MapPin, Package, Plus, Settings, Star, Truck, Users, X, Save, ClipboardList, AlertTriangle, RefreshCw, UserRound, ShieldCheck, FileText, Search, Check, Ban, RotateCcw, Eye, Pencil, Trash2, Download, Upload, Wallet, Receipt, Clock, Wrench, Boxes, Layers, Warehouse, UserCheck, UserX, Info, Lock, KeyRound } from 'lucide-react';
import { api, unwrap, nice } from '../lib/api';
import { hasPermission } from '../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section } from '../components/WorkspaceUI';
import { useModuleState } from '../components/WorkspaceUI';
import { ClientForm } from './ClientsForms';
import { InvoiceForm, ClientPaymentForm } from './FinanceForms';
export function ClientsHome({ token, user, search, open, setModal, notify }) {
  const [viewMode, setViewMode] = useState('grid');
  const { rows, loading, error, reload } = useRows('/clients', token);
  const list = rows.filter(x => JSON.stringify(x).toLowerCase().includes(search.toLowerCase()));
  return <div className="page biz-page">
    <WorkspaceHeader eyebrow="CLIENT ACCOUNTS" title="Clients" action={<div className="head-actions"><ViewToggle value={viewMode} onChange={setViewMode} />{hasPermission(user, 'clients', 'write') && <button className="primary" onClick={() => setModal({ type: 'client', reload })}>
      <Plus size={16} /> New client</button>}</div>}>
      <p className="muted">Open a client to see their projects, invoices, received payments and outstanding balance.</p>
    </WorkspaceHeader>{error && <div className="error">{error}</div>}{loading ? <div className="loading">Loading clients…</div> : <div className={viewMode === 'grid' ? 'biz-grid' : 'biz-list'}>{list.map(c => <Card key={c.id} icon={Users} title={c.name} subtitle={c.email || c.phone || 'Contact details not set'} meta={[c.phone || 'No phone']} onClick={() => open('client', c.id)} />)}</div>}{!loading && !list.length && <div className="inline-empty">No clients found. Create a client to get started.</div>}</div>;
}

export function ClientDetail({ token, user, id, back, open, setModal, notify }) {
  const [projectViewMode, setProjectViewMode] = useState('grid');
  const statementState = useRows(`/completion/clients/${id}/statement`, token);
  const s = statementState.data?.id ? statementState.data : null;
  const clientsState = useRows('/clients', token);
  const clientRecord = clientsState.rows.find(c => Number(c.id) === Number(id));
  const projects = useRows('/projects', token).rows.filter(p => Number(p.client_id) === Number(id));
  const canPay = hasPermission(user, 'client-payments', 'write');
  return <div className="page biz-page">
    <WorkspaceHeader back={back} eyebrow="CLIENT ACCOUNT" title={s?.name || 'Client'} action={hasPermission(user, 'clients', 'write') && clientRecord && <button className="secondary" onClick={() => setModal({ type: 'client', client: clientRecord, reload: clientsState.reload })}><Edit3 size={15}/> Edit client</button>}>
      <p className="muted">Invoices, receipts and outstanding amount for this client.</p>
    </WorkspaceHeader>
    <div className="stats-grid biz-stats">
      <Stat label="Invoiced" value={money(s?.total_invoiced)} />
      <Stat label="Received" value={money(s?.total_received)} tone="success" />
      <Stat label="Outstanding" value={money(s?.outstanding)} tone={Number(s?.outstanding) > 0 ? 'danger' : 'success'} />
    </div>
    <Section title="Projects" eyebrow={`${projects.length} PROJECTS`} action={<ViewToggle value={projectViewMode} onChange={setProjectViewMode} />}>{projects.length ? <div className={projectViewMode === 'grid' ? 'biz-grid compact-grid' : 'biz-list'}>{projects.map(p => <Card key={p.id} icon={Building2} title={p.name} subtitle={p.status} meta={[money(p.budget)]} onClick={() => open('project', p.id)} />)}</div> : <div className="inline-empty">No projects linked.</div>}</Section>
    <Section title="Invoices & payments" eyebrow="ACCOUNT HISTORY" action={<div className="action-row">{hasPermission(user, 'client-payments', 'write') && <button className="secondary small-btn" onClick={() => setModal({ type: 'invoice', clientId: id, projects, token, notify, onCreated: statementState.reload })}>
      <Plus size={14} /> New invoice</button>}{canPay && <button className="secondary small-btn" onClick={() => setModal({ type: 'clientPayment', clientId: id, token, notify, onPaid: statementState.reload })}>
        <CircleDollarSign size={14} /> Record payment</button>}</div>}>
      <div className="biz-table">
        <table>
          <thead>
            <tr>
              <th>Invoice</th>
              <th>Amount</th>
              <th>Paid</th>
              <th>Balance</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>{(s?.invoices || []).map(i => <tr key={i.id}>
            <td>{i.invoice_number}</td>
            <td>{money(i.amount)}</td>
            <td>{money(i.paid)}</td>
            <td>{money(Number(i.amount) - Number(i.paid))}</td>
            <td>{i.status}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </Section>
  </div>
}

export function ClientModal() { return null }

export default function ClientsPage({ root = 'clients', routeIds = [], routeStack = null, token, user, search, onNavigate }) {
  const { current, open, back, modal, setModal, toast, notify } = useModuleState(root, routeIds, routeStack, onNavigate);
  const common = { token, user, search, open, back, modal, setModal, notify, root, onNavigate };
  let content = current.type === 'client' ? <ClientDetail {...common} id={current.id} /> : <ClientsHome {...common} />;
  const close = () => setModal(null);
  return <>{content}
    {modal?.type === 'client' && <ClientForm modal={modal} close={close} token={token} notify={notify} />}
    {modal?.type === 'invoice' && <InvoiceForm modal={modal} close={close} token={token} notify={notify} />}
    {modal?.type === 'clientPayment' && <ClientPaymentForm modal={modal} close={close} token={token} notify={notify} setModal={setModal} />}
    {toast && <div className="biz-toast" role="alert" aria-live="assertive">{toast}</div>}
  </>;
}
