import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Building2, CalendarDays, CheckCircle2, ChevronRight, CircleDollarSign, Edit3, HardHat, MapPin, Package, Plus, Settings, Star, Truck, Users, X, Save, ClipboardList, AlertTriangle, RefreshCw, UserRound, ShieldCheck, FileText, Search, Check, Ban, RotateCcw, Eye, Pencil, Trash2, Download, Upload, Wallet, Receipt, Clock, Wrench, Boxes, Layers, Warehouse, UserCheck, UserX, Info, Lock, KeyRound } from 'lucide-react';
import { api, unwrap, nice } from '../lib/api';
import { hasPermission } from '../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section } from '../components/WorkspaceUI';
import { useModuleState } from '../components/WorkspaceUI';
import { InvoiceForm, ClientPaymentForm, ContractorPaymentForm } from './FinanceForms';
export function FinanceHome({ token, user, open, setModal }) {
  const cp = useRows('/client-payments', token);
  const kp = useRows('/contractor-payments', token);
  const clients = useRows('/clients', token).rows;
  const contractors = useRows('/contractors', token).rows;
  return <div className="page biz-page">
    <WorkspaceHeader eyebrow="FINANCE" title="Payments" action={<div className="head-actions">{hasPermission(user, 'client-payments', 'write') && <button className="primary" onClick={() => setModal({ type: 'clientPayment', token, onPaid: async () => { await cp.reload(); await kp.reload(); } })}><Plus size={16} /> Record client receipt</button>}{hasPermission(user, 'contractor-payments', 'write') && <button className="secondary" onClick={() => setModal({ type: 'contractorPayment', token, onPaid: async () => { await cp.reload(); await kp.reload(); } })}><Plus size={16} /> Record contractor payment</button>}</div>}>
      <p className="muted">Finance is organized around the person/account, with project context shown on every payment.</p>
    </WorkspaceHeader>
    <div className="stats-grid biz-stats">
      <Stat label="Client receipts" value={money(cp.rows.reduce((s, x) => s + Number(x.amount || 0), 0))} />
      <Stat label="Contractor payments" value={money(kp.rows.reduce((s, x) => s + Number(x.amount || 0), 0))} />
    </div>
    <div className="two-col">
      <Section title="Client receipts" eyebrow="MONEY IN">
        <div className="stack-list">{cp.rows.slice(0, 20).map(x => <div className="list-row" key={x.id}>
          <div>
            <b>{x.client_name || clients.find(c => Number(c.id) === Number(x.client_id))?.name}</b>
            <span>{x.project_name || 'Project'} • {x.invoice_reference}</span>
          </div>
          <strong>{money(x.amount)}</strong>
        </div>)}</div>
      </Section>
      <Section title="Contractor payments" eyebrow="MONEY OUT">
        <div className="stack-list">{kp.rows.slice(0, 20).map(x => <div className="list-row" key={x.id}>
          <div>
            <b>{x.contractor_name || contractors.find(c => Number(c.id) === Number(x.contractor_id))?.name}</b>
            <span>{x.project_name || 'Project'} • {x.reference || 'No reference'}</span>
          </div>
          <strong>{money(x.amount)}</strong>
        </div>)}</div>
      </Section>
    </div>
  </div>
}

export default function FinancePage({ root = 'finance', routeIds = [], routeStack = null, token, user, search, onNavigate }) {
  const { current, open, back, modal, setModal, toast, notify } = useModuleState(root, routeIds, routeStack, onNavigate);
  const common = { token, user, search, open, back, modal, setModal, notify, root, onNavigate };
  let content = <FinanceHome {...common} />;
  const close = () => setModal(null);
  return <>{content}
    {modal?.type === 'invoice' && <InvoiceForm modal={modal} close={close} token={token} notify={notify} />}
    {modal?.type === 'clientPayment' && <ClientPaymentForm modal={modal} close={close} token={token} notify={notify} setModal={setModal} />}
    {modal?.type === 'contractorPayment' && <ContractorPaymentForm modal={modal} close={close} token={token} notify={notify} />}
    {toast && <div className="biz-toast" role="alert" aria-live="assertive">{toast}</div>}
  </>;
}
