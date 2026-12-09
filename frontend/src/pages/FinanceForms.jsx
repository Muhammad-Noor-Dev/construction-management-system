import { useEffect, useMemo, useState } from 'react';
import { api, unwrap, nice } from '../lib/api';
import { hasPermission } from '../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section, FormButton } from '../components/WorkspaceUI';
export function ClientPaymentForm({ modal, close, token, notify, setModal }) {
  const clients = useRows('/clients', token).rows;
  const projects = useRows('/projects', token).rows;
  const [clientId, setClientId] = useState(modal.clientId || '');
  const [statement, setStatement] = useState(null);
  const projectId = modal.projectId || '';
  useEffect(() => { if (modal.clientId) setClientId(String(modal.clientId)); }, [modal.clientId]);
  useEffect(() => { if (clientId) (async () => { setLoadingStatement(true); try { setStatement(unwrap(await api(`/completion/clients/${clientId}/statement`, { token }))) } catch (e) { setStatement(null); notify(e.message) } finally { setLoadingStatement(false) } })(); else setStatement(null); }, [clientId, token]);
  const invoices = (statement?.invoices || []).filter(i => cents(Number(i.amount || 0) - Number(i.paid || 0)) > 0 && (!projectId || Number(i.project_id) === Number(projectId)));
  const [loadingStatement, setLoadingStatement] = useState(false);
  const [f, setF] = useState({ invoiceReference: '', amount: '', paymentDate: today(), paymentMethod: 'Bank Transfer', notes: '' });
  const inv = invoices.find(x => x.invoice_number === f.invoiceReference);
  const save = async () => {
    const amount = cents(f.amount);
    const outstanding = inv ? cents(Number(inv.amount) - Number(inv.paid)) : 0;
    if (!f.invoiceReference) {
      notify('Select an invoice.');
      return
    }
    if (!amount || amount <= 0 || !Number.isFinite(amount)) {
      notify('Enter a valid payment amount greater than zero.');
      return
    }
    if (cents(amount) > cents(outstanding)) {
      notify(`Payment exceeds the outstanding balance of ${cents(outstanding).toFixed(2)}.`);
      return
    }
    if (f.paymentDate < today() && !window.confirm('The payment date is in the past. Are you sure you want to continue?')) return;
    try {
      await api('/completion/client-payments', { method: 'POST', token, body: { invoiceReference: f.invoiceReference, amount, paymentDate: f.paymentDate, paymentMethod: f.paymentMethod, notes: f.notes } });
      close();
      notify('Client payment recorded.');
      modal.onPaid?.()
    } catch (e) { notify(e.message) }
  };
  return <Modal title="Record client payment" onClose={close} actions={<>
    <FormButton onClick={close}>Cancel</FormButton>
    <FormButton primary onClick={save}>Save payment</FormButton>
  </>}>
    {projectId ? <div className="context-strip">
      <span>Project</span>
      <b>{projects.find(p => Number(p.id) === Number(projectId))?.name || '—'}</b>
    </div> : <Field label="Client">
      <select value={clientId} onChange={e => {
        setClientId(e.target.value);
        setF({ ...f, invoiceReference: '', amount: '' })
      }}>
        <option value="">Select client</option>{clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
    </Field>}
    <Field label="Invoice with balance due">
      <select value={f.invoiceReference} onChange={e => setF({ ...f, invoiceReference: e.target.value, amount: '' })} disabled={!clientId || loadingStatement || !invoices.length}>
        <option value="">{loadingStatement ? 'Loading invoices…' : !clientId ? 'Select a client first' : !invoices.length ? 'No unpaid invoices for this client' : 'Choose an outstanding invoice'}</option>{invoices.map(i => <option key={i.id} value={i.invoice_number}>{i.invoice_number} · {i.description || 'Client invoice'} · Due {money(Math.max(0, Number(i.amount) - Number(i.paid)))}</option>)}</select>
    </Field>
    {clientId && !loadingStatement && !invoices.length && <div className="account-callout"><b>No outstanding invoice found</b><span>Create an invoice for this client before recording a payment. This keeps the payment ledger linked to the correct invoice.</span><button className="secondary small-btn" onClick={() => setModal?.({ type: 'invoice', clientId, onCreated: () => setModal?.({ type: 'clientPayment', clientId, token, notify }) })}>Create invoice</button></div>}
    {inv && <div className="account-callout">
      <span>Invoice outstanding</span>
      <strong>{money(cents(Number(inv.amount) - Number(inv.paid)))}</strong>
    </div>}
    <Field label="Payment amount (PKR)">
      <input type="number" min="0.01" max={inv ? cents(Number(inv.amount) - Number(inv.paid)) : undefined} step="0.01" value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} />
    </Field>
    <Field label="Payment date">
      <input type="date" value={f.paymentDate} onChange={e => { const v=e.target.value; if (v && v < today() && !window.confirm('This date is in the past. Are you sure you want to continue?')) return; setF({ ...f, paymentDate: v }); }} />
    </Field>
    <Field label="Payment method (optional)">
      <input value={f.paymentMethod} onChange={e => setF({ ...f, paymentMethod: e.target.value })} />
    </Field>
    <Field label="Notes (optional)">
      <textarea value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} />
    </Field>
  </Modal>
}

export function ContractorPaymentForm({ modal, close, token, notify }) {
  const contractors = useRows('/contractors', token).rows;
  const projects = useRows('/projects', token).rows;
  const payments = useRows('/contractor-payments', token).rows;
  const c = contractors.find(x => Number(x.id) === Number(modal.contractorId));
  const assignment = modal.assignment;
  const initialProject = assignment?.project_id || modal.projectId || '';
  const [f, setF] = useState({ contractorId: modal.contractorId || '', projectId: initialProject, amount: '', paymentDate: today(), paymentMethod: 'Bank Transfer', notes: '' });
  const [statement, setStatement] = useState(null);
  useEffect(() => { let live = true; setStatement(null); if (f.contractorId) (async () => { try { const result = unwrap(await api(`/completion/contractors/${f.contractorId}/statement`, { token })); if (live) setStatement(result) } catch (e) { if (live) notify(e.message) } })(); return () => { live = false } }, [f.contractorId, token]);
  const assignmentRows = statement?.assignments || [];
  const selectedContractor = contractors.find(x => Number(x.id) === Number(f.contractorId));
  const selectedAssignment = assignmentRows.find(a => Number(a.project_id) === Number(f.projectId)) || assignment;
  const projectPaid = cents(payments.filter(p => Number(p.contractor_id) === Number(f.contractorId) && Number(p.project_id) === Number(f.projectId)).reduce((sum, p) => sum + Number(p.amount || 0), 0));
  const projectPayable = cents(selectedAssignment?.payable_amount || 0);
  const projectOutstanding = cents(Math.max(0, projectPayable - projectPaid));
  const outstanding = cents(selectedAssignment ? projectOutstanding : Number(statement?.outstanding || 0));
  const save = async () => {
    const amount = cents(f.amount);
    if (!f.contractorId || !f.projectId) {
      notify('Select the project assignment before recording payment.');
      return
    }
    if (!amount || amount <= 0) {
      notify('Enter a payment amount greater than zero.');
      return
    }
    if (cents(amount) > cents(outstanding)) {
      notify(`Payment exceeds the outstanding balance of ${cents(outstanding).toFixed(2)}.`);
      return
    }
    if (f.paymentDate < today() && !window.confirm('The payment date is in the past. Are you sure you want to continue?')) return;
    try {
      await api('/contractor-payments', { method: 'POST', token, body: { contractorId: Number(f.contractorId), projectId: Number(f.projectId), amount, paymentDate: f.paymentDate, paymentMethod: f.paymentMethod, notes: f.notes } });
      close();
      notify('Contractor payment recorded.');
      modal.onPaid?.()
    } catch (e) { notify(e.message) }
  };
  return <Modal title="Record contractor payment" onClose={close} actions={<>
    <FormButton onClick={close}>Cancel</FormButton>
    <FormButton primary onClick={save}>Save payment</FormButton>
  </>}>
    {!modal.contractorId && <Field label="Contractor"><select value={f.contractorId} onChange={e => setF(v => ({ ...v, contractorId: e.target.value, projectId: '', amount: '' }))}><option value="">Select contractor</option>{contractors.map(x => <option key={x.id} value={x.id}>{x.name}{x.specialization ? ` • ${x.specialization}` : ''}</option>)}</select></Field>}
    <div className="account-callout">
      <b>{c?.name || selectedContractor?.name || 'Contractor'}</b>
      <span>{selectedAssignment?.project_name || projects.find(p => Number(p.id) === Number(f.projectId))?.name || 'Project'}{selectedAssignment?.site_name ? ` • ${selectedAssignment.site_name}` : ''}</span>
      <strong>Outstanding: {money(outstanding)}</strong>
    </div>
    {assignment ? <div className="context-strip">
      <span>Project</span>
      <b>{assignment.project_name || projects.find(p => Number(p.id) === Number(f.projectId))?.name || '—'}</b>
      <span>Site</span>
      <b>{assignment.site_name || '—'}</b>
    </div> : <Field label="Project">
      <select value={f.projectId} onChange={e => setF({ ...f, projectId: e.target.value, amount: '' })} disabled={!f.contractorId}>
        <option value="">Select project assignment</option>{assignmentRows.map(a => <option key={a.id} value={a.project_id}>{a.project_name} • {a.site_name}</option>)}</select>
    </Field>}
    <Field label="Amount (PKR)">
      <input type="number" min="0.01" max={outstanding || undefined} step="0.01" value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} />
    </Field>
    <Field label="Payment date">
      <input type="date" value={f.paymentDate} onChange={e => { const v=e.target.value; if (v && v < today() && !window.confirm('This date is in the past. Are you sure you want to continue?')) return; setF({ ...f, paymentDate: v }); }} />
    </Field>
    <Field label="Payment method (optional)">
      <input value={f.paymentMethod} onChange={e => setF({ ...f, paymentMethod: e.target.value })} />
    </Field>
    <Field label="Notes (optional)">
      <textarea value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} />
    </Field>
  </Modal>
}

export function InvoiceForm({ modal, close, token, notify }) {
  const clients = useRows('/clients', token).rows;
  const projects = useRows('/projects', token).rows;
  const [f, setF] = useState({ clientId: modal.clientId || '', projectId: '', invoiceNumber: `INV-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`, description: '', amount: '', issueDate: today(), dueDate: '' });
  const save = async () => {
    if (!f.clientId || !f.invoiceNumber.trim() || !(Number(f.amount) > 0) || !f.issueDate) { notify('Complete client, invoice reference, positive amount, and issue date.'); return; }
    if (f.dueDate && f.dueDate < f.issueDate) { notify('Due date cannot be before the invoice issue date.'); return; }
    if (f.issueDate < today() && !window.confirm('The invoice issue date is in the past. Are you sure you want to continue?')) return;
    if (f.dueDate && f.dueDate < today() && !window.confirm('The invoice due date is in the past. Are you sure you want to continue?')) return;
    try {
      await api('/completion/invoices', { method: 'POST', token, body: { ...f, clientId: Number(f.clientId), projectId: f.projectId ? Number(f.projectId) : null, amount: Number(f.amount), dueDate: f.dueDate || null } });
      close();
      notify('Invoice created.');
      modal.onCreated?.()
    } catch (e) { notify(e.message) }
  };
  return <Modal title="Create client invoice" onClose={close} actions={<>
    <FormButton onClick={close}>Cancel</FormButton>
    <FormButton primary onClick={save}>Create invoice</FormButton>
  </>}>
    <Field label="Client">
      <select value={f.clientId} onChange={e => setF({ ...f, clientId: e.target.value })}>
        <option value="">Select client</option>{clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
    </Field>
    <Field label="Project context">
      <select value={f.projectId} onChange={e => setF({ ...f, projectId: e.target.value, amount: '' })} disabled={!f.contractorId}>
        <option value="">No specific project</option>{projects.filter(p => !f.clientId || Number(p.client_id) === Number(f.clientId)).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
    </Field>
    <Field label="Invoice reference">
      <input value={f.invoiceNumber} onChange={e => setF({ ...f, invoiceNumber: e.target.value })} />
    </Field>
    <Field label="Description">
      <input value={f.description} onChange={e => setF({ ...f, description: e.target.value })} />
    </Field>
    <Field label="Amount (PKR)">
      <input type="number" value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} />
    </Field>
    <Field label="Issue date">
      <input type="date" value={f.issueDate} onChange={e => { const v=e.target.value; if (v && v < today() && !window.confirm('This date is in the past. Are you sure you want to continue?')) return; setF({ ...f, issueDate: v }); }} />
    </Field>
    <Field label="Due date">
      <input type="date" value={f.dueDate} onChange={e => { const v=e.target.value; if (v && v < today() && !window.confirm('The due date is in the past. Are you sure you want to continue?')) return; setF({ ...f, dueDate: v }); }} />
    </Field>
  </Modal>
}
