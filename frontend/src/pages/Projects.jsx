import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Building2, CalendarDays, CheckCircle2, ChevronRight, CircleDollarSign, Edit3, HardHat, MapPin, Package, Plus, Settings, Star, Truck, Users, X, Save, ClipboardList, AlertTriangle, RefreshCw, UserRound, ShieldCheck, FileText, Search, Check, Ban, RotateCcw, Eye, Pencil, Trash2, Download, Upload, Wallet, Receipt, Clock, Wrench, Boxes, Layers, Warehouse, UserCheck, UserX, Info, Lock, KeyRound } from 'lucide-react';
import { api, unwrap, nice } from '../lib/api';
import { hasPermission } from '../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section } from '../components/WorkspaceUI';
import { useModuleState } from '../components/WorkspaceUI';
import { SiteMaterialForm, SiteForm, CostForm, CompletionForm } from './ProjectsForms';
import { ContractorAssignmentForm } from './ContractorsForms';
import { EmployeeAssignmentForm } from './WorkforceForms';
import { ClientPaymentForm } from './FinanceForms';
import { MaterialRequestForm } from './RequestsForms';
export function ProjectsHome({ token, user, search, open, setModal, notify }) {
  const [viewMode, setViewMode] = useState('grid');
  const { rows, loading, error, reload } = useRows('/projects', token);
  const allSites = useRows('/sites', token).rows;
  const clients = useRows('/clients', token).rows;
  const list = rows.filter(p => JSON.stringify(p).toLowerCase().includes(search.toLowerCase()));
  const canWrite = hasPermission(user, 'projects', 'write');
  return <div className="page biz-page">
    <WorkspaceHeader eyebrow="PROJECT DELIVERY" title="Projects" action={<div className="head-actions"><ViewToggle value={viewMode} onChange={setViewMode} />{canWrite && <button className="primary" onClick={() => setModal({ type: 'project', clients, reload })}>
      <Plus size={16} /> New project</button>}<button className="secondary" onClick={reload}>Refresh</button>
    </div>}>
      <p className="muted">Choose a project to enter its workspace. Sites, contractors, costs, client money and progress live inside the project.</p>
    </WorkspaceHeader>{error && <div className="error">{error}</div>}{loading ? <div className="loading">Loading projects…</div> : <div className={viewMode === 'grid' ? 'biz-grid' : 'biz-list'}>{list.map(p => <Card key={p.id} icon={Building2} title={p.name} subtitle={`${p.client_name || p.clientName || 'Client'} • ${p.status || 'Active'}`} meta={[money(p.budget), `${pct(p.completion_percentage ?? p.completionPercentage)}% complete`, `${allSites.filter(s => Number(s.project_id) === Number(p.id)).length} sites`]} onClick={() => open('project', p.id)} actions={canWrite ? <><button className="secondary small-btn" onClick={() => setModal({ type: 'project', project: p, clients, reload })}>Edit</button><select aria-label={`Change status for ${p.name}`} value={p.status || 'Active'} onChange={async e => { let status=e.target.value; let completionPercentage=Number(p.completion_percentage ?? p.completionPercentage ?? 0); if (status === 'Completed' && completionPercentage !== 100) { if (!window.confirm('A completed project must be 100% complete. Set completion to 100% and mark this project Completed?')) { e.target.value=p.status || 'Active'; return; } completionPercentage=100; } try { await api(`/projects/${p.id}`, { method: 'PUT', token, body: { name:p.name, clientId:Number(p.client_id ?? p.clientId), budget:Number(p.budget), startDate:String(p.start_date ?? p.startDate).slice(0,10), endDate:String(p.end_date ?? p.endDate).slice(0,10), status, completionPercentage } }); await reload(); notify(`Project status changed to ${status}${completionPercentage === 100 ? ' (100% complete)' : ''}.`); } catch(err) { await reload(); notify(`Project status was not changed: ${err.message}`); } }}><option>Active</option><option>On Hold</option><option>Completed</option><option>Delayed</option></select></> : null} />)}</div>}{!loading && !list.length && <div className="biz-empty">No projects found.</div>}</div>;
}

export function ProjectModal({ modal, setModal, token, user, notify }) {
  if (!modal || modal.type !== 'project') return null;
  const clients = modal.clients || [];
  const existing = modal.project || {};
  const [form, setForm] = useState({ name: existing.name || '', clientId: String(existing.client_id || existing.clientId || ''), budget: existing.budget ?? '', startDate: String(existing.start_date || existing.startDate || '').slice(0, 10), endDate: String(existing.end_date || existing.endDate || '').slice(0, 10), status: existing.status || 'Active', completionPercentage: existing.completion_percentage ?? existing.completionPercentage ?? 0 });
  const [saving, setSaving] = useState(false);
  useEffect(() => { setForm({ name: existing.name || '', clientId: String(existing.client_id || existing.clientId || ''), budget: existing.budget ?? '', startDate: String(existing.start_date || existing.startDate || '').slice(0, 10), endDate: String(existing.end_date || existing.endDate || '').slice(0, 10), status: existing.status || 'Active', completionPercentage: existing.completion_percentage ?? existing.completionPercentage ?? 0 }); }, [existing.id, existing.name, existing.client_id, existing.budget, existing.start_date, existing.end_date, existing.status, existing.completion_percentage]);
  const save = async () => {
    if (!form.name.trim() || !form.clientId || !form.budget || !form.startDate || !form.endDate) { notify('Please complete the project name, client, budget and dates.'); return; }
    if (Number(form.budget) <= 0 || !Number.isFinite(Number(form.completionPercentage)) || Number(form.completionPercentage) < 0 || Number(form.completionPercentage) > 100 || form.endDate < form.startDate) { notify('Budget must be positive, completion must be 0–100%, and end date cannot be before start date.'); return; }
    if (form.status === 'Completed' && Number(form.completionPercentage) !== 100) { notify('A project can only be marked Completed when completion is 100%. Update completion to 100% or choose another status.'); return; }
    setSaving(true);
    try {
      await api(existing.id ? `/projects/${existing.id}` : '/projects', { method: existing.id ? 'PUT' : 'POST', token, body: { name: form.name.trim(), clientId: Number(form.clientId), budget: Number(form.budget), startDate: form.startDate, endDate: form.endDate, status: form.status, completionPercentage: Number(form.completionPercentage) } });
      await modal.reload?.();
      setModal(null);
      notify(existing.id ? 'Project updated successfully.' : 'Project created successfully.');
    } catch (e) { notify(`Project was not saved: ${e.message}`); } finally { setSaving(false); }
  };
  return <Modal title={existing.id ? 'Edit project' : 'Create project'} onClose={() => setModal(null)} actions={<>
    <button className="secondary" onClick={() => setModal(null)}>Cancel</button>
    <button className="primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save project'}</button>
  </>}>
    <Field label="Project name">
      <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
    </Field>
    <Field label="Client">
      <select value={form.clientId} onChange={e => setForm({ ...form, clientId: e.target.value })}>
        <option value="">Select client by name</option>{clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
    </Field>
    <Field label="Budget (PKR)">
      <input type="number" value={form.budget} onChange={e => setForm({ ...form, budget: e.target.value })} />
    </Field>
    <Field label="Start date">
      <input type="date" value={form.startDate} onChange={e => { const v=e.target.value; if (v && v < today() && !window.confirm('This date is in the past. Are you sure you want to continue?')) return; setForm({ ...form, startDate: v }); }} />
    </Field>
    <Field label="End date">
      <input type="date" min={form.startDate || undefined} value={form.endDate} onChange={e => { const v=e.target.value; if (v && v < form.startDate) { notify('Project end date cannot be before the start date.'); return; } if (v && v < today() && !window.confirm('This date is in the past. Are you sure you want to continue?')) return; setForm({ ...form, endDate: v }); }} />
    </Field>
    <Field label="Completion percentage">
      <input type="number" min="0" max="100" step="1" value={form.completionPercentage} onChange={e => setForm({ ...form, completionPercentage: e.target.value })} />
    </Field>
    <Field label="Status">
      <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{['Active', 'On Hold', 'Completed', 'Delayed'].map(x => <option key={x}>{x}</option>)}</select>
    </Field>
  </Modal>;
}

export function ProjectDetail({ token, user, id, back, open, setModal, notify }) {
  const [siteViewMode, setSiteViewMode] = useState('grid');
  const projectState = useRows(`/projects/${id}`, token);
  const p = projectState.data;
  const sitesState = useRows('/sites', token);
  const sites = sitesState.rows.filter(s => Number(s.project_id) === Number(id));
  const assignmentsState = useRows('/project-contractors', token);
  const assignments = assignmentsState.rows.filter(a => Number(a.project_id) === Number(id));
  const costsState = useRows('/project-costs', token);
  const costs = costsState.rows.filter(c => Number(c.project_id || id) === Number(id));
  const clientPaymentsState = useRows('/client-payments', token);
  const clientPayments = clientPaymentsState.rows.filter(x => Number(x.project_id) === Number(id));
  const contractorPaymentsState = useRows('/contractor-payments', token);
  const contractorPayments = contractorPaymentsState.rows.filter(x => Number(x.project_id) === Number(id));
  const clientsState = useRows('/clients', token);
  const clients = clientsState.rows;
  const contractorsState = useRows('/contractors', token);
  const contractors = contractorsState.rows;
  const costSummaryState = useRows(`/project-costs/${id}/summary`, token);
  const costSummary = costSummaryState.data;
  const project = p?.id ? p : null;
  const clientStatementState = useRows(project?.client_id || project?.clientId ? `/completion/clients/${project.client_id || project.clientId}/statement` : '/clients', token);
  const clientStatement = clientStatementState.data;
  const reloadProjectData = async () => { await Promise.all([projectState.reload(), sitesState.reload(), assignmentsState.reload(), costsState.reload(), clientPaymentsState.reload(), contractorPaymentsState.reload(), clientsState.reload(), contractorsState.reload(), costSummaryState.reload(), clientStatementState.reload()]); };
  const projectInvoices = (clientStatement?.invoices || []).filter(i => Number(i.project_id) === Number(id));
  const projectClientInvoiced = projectInvoices.reduce((s, x) => s + Number(x.amount || 0), 0);
  const projectClientPaid = projectInvoices.reduce((s, x) => s + Number(x.paid || 0), 0);
  const budget = Number(project?.budget || costSummary?.planned_cost || 0);
  const actual = Number(costSummary?.actual_cost || 0);
  const clientPaid = clientPayments.reduce((s, x) => s + Number(x.amount || 0), 0);
  const clientOutstanding = Math.max(0, projectClientInvoiced - projectClientPaid);
  const contractorPaid = contractorPayments.reduce((s, x) => s + Number(x.amount || 0), 0);
  const payable = assignments.reduce((s, x) => s + Number(x.payable_amount || 0), 0);
  const completion = project?.completion_percentage ?? project?.completionPercentage ?? 0;
  const canWrite = hasPermission(user, 'projects', 'write');
  async function updateCompletion() { if (!project) { notify('Project details are still loading. Please wait and try again.'); return; } setModal({ type: 'completion', project, token, notify, reload: reloadProjectData }); }
  return <div className="page biz-page">
    <WorkspaceHeader back={back} eyebrow="PROJECT WORKSPACE" title={project?.name || 'Project'} action={canWrite && <button className="secondary" onClick={() => setModal({ type: 'project', project, clients, reload: reloadProjectData })}>
      <Edit3 size={15} /> Edit project</button>}>
      <p className="muted">Everything connected to this project is managed from this view.</p>
    </WorkspaceHeader>
    <div className="project-layout">
      <main>
        <section className="biz-hero">
          <div>
            <span className={`status-pill status-${String(project?.status || 'Active').toLowerCase().replaceAll(' ','-')}`}>{project?.status || 'Active'}</span>
            <h3>{project?.name}</h3>
            <p>{project?.client_name || clients.find(c => Number(c.id) === Number(project?.client_id))?.name || 'Client not loaded'}</p>
          </div>
          <div className="completion-block">
            <span>Project completion</span>
            <Progress value={completion} />
            {canWrite && <button className="text-btn" onClick={updateCompletion}>Update percentage</button>}
          </div>
        </section>
        <section className="stats-grid biz-stats">
          <Stat label="Approved project budget" value={money(budget)} sub="Planned spending limit" />
          <Stat label="Actual costs recorded" value={money(actual)} sub={`${budget ? ((actual / budget) * 100).toFixed(1) : 0}% of approved budget consumed`} />
          <Stat label="Client receipts" value={money(clientPaid)} sub={`${money(clientOutstanding)} invoice balance`} />
          <Stat label="Contractor payments" value={money(contractorPaid)} sub={`${money(Math.max(0, payable - contractorPaid))} payable balance`} />
        </section>
        <Section title="Sites" eyebrow={`${sites.length} SITES`} action={<div className="head-actions"><ViewToggle value={siteViewMode} onChange={setSiteViewMode} />{canWrite && <button className="secondary small-btn" onClick={() => setModal({ type: 'site', projectId: id, reload: reloadProjectData })}>
          <Plus size={14} /> Add site</button>}</div>}>{sites.length ? <div className={siteViewMode === 'grid' ? 'biz-grid compact-grid' : 'biz-list'}>{sites.map(s => <Card key={s.id} icon={MapPin} title={s.name} subtitle={s.location || 'Location not set'} meta={[`${assignments.filter(a => Number(a.site_id) === Number(s.id)).length} contractors`]} onClick={() => open('site', s.id)} actions={canWrite ? <button className="secondary small-btn" onClick={() => setModal({ type: 'site', site: s, projectId: id, reload: reloadProjectData })}>Edit</button> : null} />)}</div> : <div className="inline-empty">No sites yet. Add the first site here.</div>}</Section>
        <Section title="Project financials" eyebrow="COST & MONEY">
          <div className="project-finance-overview">
            <div className="project-finance-heading"><div><span className="eyebrow">BUDGET TRACKER</span><h4>Budget used vs remaining</h4></div><strong>{budget ? `${Math.min(100, Math.max(0, actual / budget * 100)).toFixed(1)}% used` : 'Budget not set'}</strong></div>
            <div className="project-finance-track"><span style={{ width: `${budget ? Math.min(100, Math.max(0, actual / budget * 100)) : 0}%` }} /></div>
            <div className="project-finance-foot"><span><i className="finance-dot spent" /> Actual recorded cost <b>{money(actual)}</b></span><span><i className="finance-dot remaining" /> {budget - actual < 0 ? 'Over budget' : 'Budget remaining'} <b>{money(Math.abs(budget - actual))}</b></span></div>
            <p>Actual cost includes recorded project costs and contractor payments. Client invoice balances are tracked separately.</p>
          </div>
          <div className="finance-strip">
            <Stat label="Client invoice balance" value={money(clientOutstanding)} sub="Invoiced minus received" />
            <Stat label="Contractor agreed payable" value={money(payable)} sub="Across assignments" />
            <Stat label="Contractor balance due" value={money(Math.max(0, payable - contractorPaid))} sub="Payable minus paid" />
            <Stat label="Budget variance" value={money(budget - actual)} sub={budget - actual < 0 ? "Over budget: actual costs exceed budget" : "Remaining budget: budget less actual costs"} tone={budget - actual < 0 ? 'danger' : 'success'} />
          </div>
          <div className="action-row">{hasPermission(user, 'client-payments', 'write') && <button className="secondary" onClick={() => setModal({ type: 'clientPayment', projectId: id, clientId: project?.client_id || project?.clientId, token, notify, onPaid: reloadProjectData })}>
            <CircleDollarSign size={15} /> Record client payment</button>}{hasPermission(user, 'project-contractors', 'write') && <button className="secondary" onClick={() => setModal({ type: 'contractorAssignment', projectId: id, sites, contractors, reload: reloadProjectData, token, notify })}>
              <HardHat size={15} /> Assign contractor</button>}{hasPermission(user, 'project-costs', 'write') && <button className="secondary" onClick={() => setModal({ type: 'cost', projectId: id, sites, reload: reloadProjectData, token, notify })}>
                <CircleDollarSign size={15} /> Add project cost</button>}</div>
        </Section>
        <Section title="Contractors on this project" eyebrow={`${assignments.length} ASSIGNMENTS`}>{assignments.length ? <div className="stack-list">{assignments.map(a => <div className="list-row" key={a.id}>
          <div>
            <b>{a.contractor_name}</b>
            <span>{a.site_name} • payable {money(a.payable_amount)}</span>
          </div>
          <div>
            <b>{money(contractorPayments.filter(p => Number(p.contractor_id) === Number(a.contractor_id)).reduce((s, x) => s + Number(x.amount || 0), 0))}</b>
            <span>paid on this project</span>
          </div>
          <button className="icon-btn small" onClick={() => open('contractor', a.contractor_id)}>
            <ChevronRight size={17} />
          </button>
        </div>)}</div> : <div className="inline-empty">No contractor assignments yet.</div>}</Section>
      </main>
      <aside className="project-sidebar">
        <div className="completion-side">
          <span className="eyebrow">LIVE PROJECT CONTROL</span>
          <h3>{pct(completion)}%</h3>
          <Progress value={completion} />
          <p>Keep completion updated after meaningful project updates and payments.</p>
          {canWrite && <button className="primary wide" onClick={updateCompletion}>Update completion</button>}
        </div>
        <div className="money-card">
          <h4>Client account</h4>
          <div>
            <span>Received</span>
            <b>{money(clientPaid)}</b>
          </div>
          <div>
            <span>Project budget</span>
            <b>{money(budget)}</b>
          </div>
          <small>Invoices and client payments are handled from the connected client account.</small>
        </div>
        <div className="money-card">
          <h4>Contractor account</h4>
          <div>
            <span>Payable</span>
            <b>{money(payable)}</b>
          </div>
          <div>
            <span>Paid</span>
            <b>{money(contractorPaid)}</b>
          </div>
          <div>
            <span>Outstanding</span>
            <b>{money(Math.max(0, payable - contractorPaid))}</b>
          </div>
        </div>
      </aside>
    </div>
  </div>;
}

export function SiteDetail({ token, user, id, back, open, setModal, notify }) {
  const [contractorViewMode, setContractorViewMode] = useState('grid');
  const [employeeViewMode, setEmployeeViewMode] = useState('grid');
  const siteState = useRows(`/sites/${id}`, token);
  const s = siteState.data?.id ? siteState.data : null;
  const assignmentsState = useRows('/project-contractors', token);
  const assignments = assignmentsState.rows.filter(a => Number(a.site_id) === Number(id));
  const employees = useRows('/employees', token).rows;
  const employeeAssignmentsState = useRows('/employee-site-assignments', token);
  const employeeAssignments = employeeAssignmentsState.rows.filter(a => Number(a.site_id) === Number(id));
  async function editSupervisorDailyRate(assignment) {
    const current = assignment.daily_rate_override ?? '';
    const answer = window.prompt(`Daily rate override for ${assignment.employee_name}. Leave blank to use the employee's standard daily rate.`, String(current));
    if (answer === null) return;
    const value = answer.trim() === '' ? null : Number(answer);
    if (value !== null && (!Number.isFinite(value) || value <= 0)) { notify('Enter a daily rate greater than zero, or leave it blank.'); return; }
    try {
      await api(`/employee-site-assignments/${assignment.id}/daily-rate`, { method: 'PATCH', token, body: { dailyRateOverride: value } });
      await employeeAssignmentsState.reload();
      notify('Daily rate override saved.');
    } catch (e) { notify(`Daily rate was not updated: ${e.message}`); }
  }
  const contractors = useRows('/contractors', token).rows;
  const materialsState = useRows(`/completion/sites/${id}/material-consumption`, token);
  const materials = materialsState.rows;
  const issuanceRequestsState = useRows('/material-issuance-requests', token);
  const issuanceItemsState = useRows('/material-issuance-items', token);
  const siteRequests = issuanceRequestsState.rows.filter(request => Number(request.site_id) === Number(id));
  const requestItems = issuanceItemsState.rows;
  const inventoryItems = useRows('/inventory-items', token).rows;
  const warehouses = useRows('/warehouses', token).rows;
  const canWrite = hasPermission(user, 'sites', 'write');
  const canApproveRequests = user?.role === 'Admin' || user?.role === 'Store Manager';
  async function reviewSiteRequest(request, action) {
    const reason = action === 'reject' ? window.prompt('Enter a reason for rejecting this material request:') : '';
    if (action === 'reject' && !reason?.trim()) return;
    try {
      if (action === 'approve') {
        await api(`/completion/issuances/${request.id}/approve`, { method: 'POST', token });
      } else {
        await api(`/completion/issuances/${request.id}/reject`, { method: 'POST', token, body: { rejectionReason: reason.trim() } });
      }
      await Promise.all([issuanceRequestsState.reload(), issuanceItemsState.reload(), materialsState.reload()]);
      notify(action === 'approve' ? 'Material request approved and stock issued.' : 'Material request rejected. Stock was not changed.');
    } catch (e) {
      notify(`Request #${request.id} was not ${action === 'approve' ? 'approved' : 'rejected'}: ${e.message}`);
    }
  }
  return <div className="page biz-page">
    <WorkspaceHeader back={back} eyebrow="SITE WORKSPACE" title={s?.name || 'Site'} action={canWrite && <button className="secondary" onClick={() => setModal({ type: 'site', site: s, reload: siteState.reload })}>
      <Edit3 size={15} /> Edit site</button>}>
      <p className="muted">Site team, contractor responsibility and material consumption stay together here.</p>
    </WorkspaceHeader>
    <div className="biz-hero site-hero">
      <div>
        <span className="status-pill">SITE</span>
        <h3>{s?.location || 'Location not set'}</h3>
        <p>Project: {s?.project_name || '—'}</p>
      </div>
      <div>
        <Stat label="Contractors" value={assignments.length} />
        <Stat label="Employees" value={employeeAssignments.length} />
      </div>
    </div>
    <div className="two-col">
      <Section title="Site team" eyebrow="CONTRACTORS" action={<div className="head-actions"><ViewToggle value={contractorViewMode} onChange={setContractorViewMode} />{hasPermission(user, 'project-contractors', 'write') && <button className="secondary small-btn" onClick={() => setModal({ type: 'contractorAssignment', siteId: id, projectId: s?.project_id, contractors, sites: [s], reload: assignmentsState.reload, token, notify })}>
        <Plus size={14} /> Assign contractor</button>}</div>}>{assignments.length ? <div className={contractorViewMode === 'grid' ? 'biz-grid compact-grid' : 'stack-list'}>{assignments.map(a => contractorViewMode === 'grid' ? <Card key={a.id} icon={HardHat} title={a.contractor_name || 'Contractor'} subtitle={a.contractor_specialization || 'Contractor'} meta={[`${money(a.payable_amount)} payable`, a.start_date ? `From ${a.start_date}` : 'Start date not set']} onClick={() => open('contractor', a.contractor_id)} /> : <div className="list-row" key={a.id}>
          <div><b>{a.contractor_name}</b><span>{a.contractor_specialization || 'Contractor'} • {money(a.payable_amount)} payable</span></div>
          <button className="icon-btn small" onClick={() => open('contractor', a.contractor_id)}><ChevronRight size={17} /></button>
        </div>)}</div> : <div className="inline-empty">No contractor assigned. Use Assign contractor here.</div>}</Section>
      <Section title="Employees" eyebrow="SITE ROSTER" action={<div className="head-actions"><ViewToggle value={employeeViewMode} onChange={setEmployeeViewMode} />{hasPermission(user, 'assignments', 'write') && <button className="secondary small-btn" onClick={() => setModal({ type: 'employeeAssignment', siteId: id, projectId: s?.project_id, employees, reload: employeeAssignmentsState.reload, token, notify })}>
        <Plus size={14} /> Assign employee</button>}</div>}>{employeeAssignments.length ? <div className={employeeViewMode === 'grid' ? 'biz-grid compact-grid' : 'stack-list'}>{employeeAssignments.map(a => {
          const e = employees.find(x => Number(x.id) === Number(a.employee_id));
          const employeeName = a.employee_name || e?.full_name || e?.fullName || 'Employee';
          const paymentType = a.payment_type || e?.payment_type || e?.paymentType || '';
          const effectiveRate = a.daily_rate_override ?? a.daily_rate;
          const canSetRate = user?.role === 'Supervisor' && paymentType === 'Daily Rate';
          const rateMeta = paymentType === 'Daily Rate' ? `Daily rate: Rs. ${Number(effectiveRate || 0).toLocaleString('en-PK')}${a.daily_rate_override != null ? ' (site override)' : ' (standard)'}` : paymentType;
          return employeeViewMode === 'grid' ? <Card key={a.id} icon={Users} title={employeeName} subtitle={paymentType || e?.job_title || e?.jobTitle || 'Worker'} meta={[`From ${String(a.start_date || '—').slice(0,10)}`, rateMeta].filter(Boolean)} onClick={user?.role === 'Supervisor' ? undefined : () => open('employee', a.employee_id)} actions={canSetRate ? <button className="secondary small-btn" onClick={() => editSupervisorDailyRate(a)}>Set daily rate</button> : null} /> : <div className="list-row" key={a.id}>
            <div><b>{employeeName}</b><span>{paymentType || e?.job_title || e?.jobTitle || 'Worker'} • from {String(a.start_date || '—').slice(0,10)}{rateMeta ? ` • ${rateMeta}` : ''}</span></div>
            {canSetRate ? <button className="secondary small-btn" onClick={() => editSupervisorDailyRate(a)}>Set daily rate</button> : user?.role !== 'Supervisor' ? <button className="icon-btn small" onClick={() => open('employee', a.employee_id)}><ChevronRight size={17} /></button> : null}
          </div>;
        })}</div> : <div className="inline-empty">No employees assigned yet.</div>}</Section>
    </div>
    <Section title="Material consumption" eyebrow="SITE MATERIALS" action={<div className="action-row">{hasPermission(user, 'issuances', 'write') && <button className="primary small-btn" onClick={() => setModal({ type: 'materialRequest', siteId: id, sites: [s].filter(Boolean), items: inventoryItems, warehouses, token, notify, onSaved: async () => { await Promise.all([materialsState.reload(), issuanceRequestsState.reload(), issuanceItemsState.reload()]); } })}><Plus size={14}/> Request material</button>}{hasPermission(user, 'site-materials', 'write') && <button className="secondary small-btn" onClick={() => setModal({ type: 'siteMaterial', siteId: id, siteName: s?.name, items: inventoryItems.filter(i => !materials.some(m => Number(m.item_id) === Number(i.id))), reload: materialsState.reload })}><Plus size={14}/> Record material</button>}</div>}>
      <div className="biz-table">{materialsState.error ? <div className="error">Material consumption could not be loaded: {materialsState.error}</div> : materialsState.loading ? <div className="loading">Loading material consumption…</div> : materials.length ? <table>
        <thead>
          <tr>
            <th>Item</th>
            <th>Received</th>
            <th>Estimated</th>
            <th>Actual</th>
            <th>Waste</th>
            {hasPermission(user, 'site-materials', 'write') && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>{materials.map(m => <tr key={m.item_id || m.id}>
          <td>{m.item_name || m.name || 'Item'}</td>
          <td>{nice(m.received_quantity)}</td>
          <td>{nice(m.estimated_consumption)}</td>
          <td>{nice(m.actual_consumption)}</td>
          <td>{nice(m.waste_quantity)}</td>
          {hasPermission(user, 'site-materials', 'write') && <td><button className="secondary small-btn" onClick={() => setModal({ type: 'siteMaterial', siteId: id, siteName: s?.name, record: m, items: inventoryItems, reload: materialsState.reload })}>Update usage</button></td>}
        </tr>)}</tbody>
      </table> : <div className="inline-empty">No material consumption records yet.</div>}</div>
    </Section>
    <Section title="Material request history" eyebrow="REQUEST STATUS" action={<button className="secondary small-btn" onClick={() => Promise.all([issuanceRequestsState.reload(), issuanceItemsState.reload()])}>Refresh requests</button>}>
      {issuanceRequestsState.error || issuanceItemsState.error
        ? <div className="error">{issuanceRequestsState.error || issuanceItemsState.error}</div>
        : issuanceRequestsState.loading || issuanceItemsState.loading
          ? <div className="loading">Loading site material requests…</div>
          : siteRequests.length
            ? <div className="stack-list">{siteRequests.map(request => {
                const lines = requestItems.filter(item => Number(item.request_id) === Number(request.id));
                return <div className="list-row" key={request.id}>
                  <div>
                    <b>Request #{request.id} · <span className={`status-pill ${String(request.status || 'Pending').toLowerCase()}`}>{request.status || 'Pending'}</span></b>
                    <span>{lines.length ? lines.map(item => `${item.item_name}: ${item.quantity} ${item.item_unit || 'units'}`).join(' · ') : 'No items recorded on this request'} </span>
                    <span>Warehouse: {request.warehouse_name || '—'} · Requested by {request.requester_name || 'staff'} · {request.requested_at ? String(request.requested_at).slice(0, 10) : 'Date unavailable'}</span>
                    {request.rejection_reason && <span>Rejection reason: {request.rejection_reason}</span>}
                    {request.approver_name && <span>Reviewed by {request.approver_name}{request.reviewed_at ? ` · ${String(request.reviewed_at).slice(0, 10)}` : ''}</span>}
                  </div>
                  {canApproveRequests && request.status === 'Pending' && <div className="action-row">
                    <button className="secondary small-btn" onClick={() => reviewSiteRequest(request, 'reject')}>Reject</button>
                    <button className="primary small-btn" disabled={!lines.length} onClick={() => reviewSiteRequest(request, 'approve')}>Approve & issue</button>
                  </div>}
                </div>;
              })}</div>
            : <div className="inline-empty">No material requests have been submitted for this site yet. Requests submitted here will appear with their approval status.</div>}
    </Section>
  </div>;
}

export default function ProjectsPage({ root = 'projects', routeIds = [], routeStack = null, token, user, search, onNavigate }) {
  const { current, open, back, modal, setModal, toast, notify } = useModuleState(root, routeIds, routeStack, onNavigate);
  const common = { token, user, search, open, back, modal, setModal, notify, root, onNavigate };
  let content = current.type === 'project' ? <ProjectDetail {...common} id={current.id} /> : current.type === 'site' ? <SiteDetail {...common} id={current.id} /> : <ProjectsHome {...common} />;
  const close = () => setModal(null);
  return <>{content}
    {modal?.type === 'project' && <ProjectModal modal={modal} setModal={setModal} token={token} user={user} notify={notify} />}
    {modal?.type === 'site' && <SiteForm modal={modal} close={close} token={token} notify={notify} />}
    {modal?.type === 'siteMaterial' && <SiteMaterialForm modal={modal} close={close} token={token} notify={notify} />}
    {modal?.type === 'contractorAssignment' && <ContractorAssignmentForm modal={modal} close={close} token={token} notify={notify} />}
    {modal?.type === 'employeeAssignment' && <EmployeeAssignmentForm modal={modal} close={close} token={token} notify={notify} />}
    {modal?.type === 'cost' && <CostForm modal={modal} close={close} token={token} notify={notify} />}
    {modal?.type === 'completion' && <CompletionForm modal={modal} close={close} token={token} notify={notify} />}
    {modal?.type === 'clientPayment' && <ClientPaymentForm modal={modal} close={close} token={token} notify={notify} setModal={setModal} />}
    {modal?.type === 'materialRequest' && <MaterialRequestForm modal={modal} close={close} token={token} notify={notify} />}
    {toast && <div className="biz-toast" role="alert" aria-live="assertive">{toast}</div>}
  </>;
}
