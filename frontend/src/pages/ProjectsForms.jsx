import { useEffect, useMemo, useState } from 'react';
import { api, unwrap, nice } from '../lib/api';
import { hasPermission } from '../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section, FormButton } from '../components/WorkspaceUI';
export function SiteMaterialForm({ modal, close, token, notify }) {
  const record = modal.record || {};
  const [f, setF] = useState({ itemId: String(record.item_id || ''), received: String(record.received_quantity ?? 0), estimated: String(record.estimated_consumption ?? 0), actual: String(record.actual_consumption ?? 0), waste: String(record.waste_quantity ?? 0) });
  const [saving, setSaving] = useState(false);
  const save = async () => {
    const values = [f.received, f.estimated, f.actual, f.waste].map(Number);
    if ((!record.id && !f.itemId) || values.some(v => !Number.isInteger(v) || v < 0)) { notify('Choose an item and enter whole-number quantities of zero or more.'); return; }
    setSaving(true);
    try {
      const body = { received_quantity: values[0], estimated_consumption: values[1], actual_consumption: values[2], waste_quantity: values[3] };
      if (!record.id) { body.site_id = Number(modal.siteId); body.item_id = Number(f.itemId); }
      await api(record.id ? `/site-material-records/${record.id}` : '/site-material-records', { method: record.id ? 'PUT' : 'POST', token, body });
      await modal.reload?.(); close(); notify('Site material record saved.');
    } catch (e) { notify(e.message); } finally { setSaving(false); }
  };
  return <Modal title={record.id ? `Update material usage · ${record.item_name || 'Item'}` : `Record material · ${modal.siteName || 'Site'}`} onClose={close} actions={<><FormButton onClick={close}>Cancel</FormButton><FormButton primary onClick={save}>{saving ? 'Saving…' : 'Save record'}</FormButton></>}>
    {!record.id && <Field label="Inventory item"><select value={f.itemId} onChange={e=>setF({...f,itemId:e.target.value})}><option value="">Select item</option>{modal.items.map(i=><option key={i.id} value={i.id}>{i.name} · {i.unit||'units'}</option>)}</select></Field>}
    <Field label="Quantity received"><input type="number" min="0" step="1" value={f.received} onChange={e=>setF({...f,received:e.target.value})}/></Field>
    <Field label="Estimated consumption"><input type="number" min="0" step="1" value={f.estimated} onChange={e=>setF({...f,estimated:e.target.value})}/></Field>
    <Field label="Actual consumption"><input type="number" min="0" step="1" value={f.actual} onChange={e=>setF({...f,actual:e.target.value})}/></Field>
    <Field label="Waste quantity"><input type="number" min="0" step="1" value={f.waste} onChange={e=>setF({...f,waste:e.target.value})}/></Field>
    <div className="account-callout"><span>This records site-level consumption and waste. Warehouse stock changes only through warehouse receiving and approved material requests.</span></div>
  </Modal>;
}

export function SiteForm({ modal, close, token, notify }) {
  const x = modal.site || {};
  const [f, setF] = useState({ name: x.name || '', location: x.location || '', projectId: modal.projectId || x.project_id || '' });
  const save = async () => {
    try {
      await api(x.id ? `/sites/${x.id}` : '/sites', { method: x.id ? 'PUT' : 'POST', token, body: { ...f, projectId: Number(f.projectId) } });
      await modal.reload?.();
      close();
      notify(x.id ? 'Site updated.' : 'Site created.')
    } catch (e) { notify(e.message) }
  };
  return <Modal title={x.id ? 'Edit site' : 'Add site'} onClose={close} actions={<>
    <FormButton onClick={close}>Cancel</FormButton>
    <FormButton primary onClick={save}>Save site</FormButton>
  </>}>
    <Field label="Site name">
      <input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
    </Field>
    <Field label="Location">
      <textarea value={f.location} onChange={e => setF({ ...f, location: e.target.value })} />
    </Field>
  </Modal>
}

export function ContractorAssignmentForm({ modal, close, token, notify }) {
  const projectsState = useRows('/projects', token);
  const sitesState = useRows('/sites', token);
  const contractorsState = useRows('/contractors', token);
  const projects = modal.projects?.length ? modal.projects : projectsState.rows;
  const sites = modal.sites?.length ? modal.sites : sitesState.rows;
  const contractors = modal.contractors?.length ? modal.contractors : contractorsState.rows;
  const [f, setF] = useState({ projectId: modal.projectId || '', siteId: modal.siteId || '', contractorId: modal.contractorId || '', startDate: today(), endDate: '', payableAmount: '', notes: '' });
  const availableSites = sites.filter(s => !f.projectId || Number(s.project_id) === Number(f.projectId));
  const availableContractors = contractors;
  const save = async () => {
    if (!f.projectId || !f.siteId || !f.contractorId || !f.startDate) { notify('Select a project, site, contractor, and start date.'); return; }
    if (f.endDate && f.endDate < f.startDate) { notify('End date cannot be before the start date.'); return; }
    if (f.startDate < today() && !window.confirm('The assignment start date is in the past. Are you sure you want to continue?')) return;
    try {
      await api('/project-contractors', { method: 'POST', token, body: { ...f, projectId: Number(f.projectId), siteId: Number(f.siteId), contractorId: Number(f.contractorId), payableAmount: Number(f.payableAmount || 0), endDate: f.endDate || null } });
      await modal.reload?.();
      close();
      notify('Contractor assigned.')
    } catch (e) { notify(e.message) }
  };
  return <Modal title="Assign contractor" onClose={close} actions={<>
    <FormButton onClick={close}>Cancel</FormButton>
    <FormButton primary onClick={save}>Assign contractor</FormButton>
  </>}>
    <Field label="Project">
      <select value={f.projectId} onChange={e => setF({ ...f, projectId: e.target.value, siteId: '' })}>
        <option value="">Select project</option>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
    </Field>
    <Field label="Site">
      <select value={f.siteId} onChange={e => setF({ ...f, siteId: e.target.value })}>
        <option value="">Select site</option>{availableSites.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
    </Field>
    <Field label="Contractor">
      <select value={f.contractorId} onChange={e => setF({ ...f, contractorId: e.target.value })}>
        <option value="">Select contractor</option>{availableContractors.map(c => <option key={c.id} value={c.id}>{c.name} • {c.specialization || 'General'}</option>)}</select>
    </Field>
    <Field label="Start date">
      <input type="date" value={f.startDate} onChange={e => { const v=e.target.value; if (v && v < today() && !window.confirm('This date is in the past. Are you sure you want to continue?')) return; setF({ ...f, startDate: v }); }} />
    </Field>
    <Field label="End date">
      <input type="date" min={f.startDate || undefined} value={f.endDate} onChange={e => { const v=e.target.value; if (v && v < f.startDate) { notify('End date cannot be before the start date.'); return; } if (v && v < today() && !window.confirm('This date is in the past. Are you sure you want to continue?')) return; setF({ ...f, endDate: v }); }} />
    </Field>
    <Field label="Payable amount (PKR, optional)">
      <input type="number" value={f.payableAmount} onChange={e => setF({ ...f, payableAmount: e.target.value })} />
    </Field>
    <Field label="Notes">
      <textarea value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} />
    </Field>
  </Modal>
}

export function EmployeeAssignmentForm({ modal, close, token, notify }) {
  const employees = (modal.employees || []).filter(employee => (employee.is_active ?? employee.isActive) !== false);
  const [f, setF] = useState({ employeeId: '', siteId: modal.siteId || '', startDate: today(), endDate: '', dailyRateOverride: '' });
  const save = async () => {
    if (!f.employeeId || !f.siteId || !f.startDate) { notify('Select an employee, site, and start date.'); return; }
    if (f.endDate && f.endDate < f.startDate) { notify('End date cannot be before the start date.'); return; }
    if (f.startDate < today() && !window.confirm('The assignment start date is in the past. Are you sure you want to continue?')) return;
    try {
      await api('/employee-site-assignments', { method: 'POST', token, body: { ...f, employeeId: Number(f.employeeId), siteId: Number(f.siteId), endDate: f.endDate || null, dailyRateOverride: f.dailyRateOverride ? Number(f.dailyRateOverride) : null } });
      await modal.reload?.();
      close();
      notify('Employee assigned to site.')
    } catch (e) { notify(e.message) }
  };
  return <Modal title="Assign employee to site" onClose={close} actions={<>
    <FormButton onClick={close}>Cancel</FormButton>
    <FormButton primary onClick={save}>Assign employee</FormButton>
  </>}>
    <Field label="Employee">
      <select value={f.employeeId} onChange={e => setF({ ...f, employeeId: e.target.value })}>
        <option value="">Select employee</option>{employees.map(e => <option key={e.id} value={e.id}>{e.full_name || e.fullName} • {e.job_title || e.jobTitle || 'Employee'}</option>)}</select>
    </Field>
    <Field label="Start date">
      <input type="date" value={f.startDate} onChange={e => { const v=e.target.value; if (v && v < today() && !window.confirm('This date is in the past. Are you sure you want to continue?')) return; setF({ ...f, startDate: v }); }} />
    </Field>
    <Field label="End date">
      <input type="date" min={f.startDate || undefined} value={f.endDate} onChange={e => { const v=e.target.value; if (v && v < f.startDate) { notify('End date cannot be before the start date.'); return; } if (v && v < today() && !window.confirm('This date is in the past. Are you sure you want to continue?')) return; setF({ ...f, endDate: v }); }} />
    </Field>
    <Field label="Daily rate override (optional)">
      <input type="number" min="0.01" step="0.01" value={f.dailyRateOverride} onChange={e => setF({ ...f, dailyRateOverride: e.target.value })} />
    </Field>
  </Modal>
}

export function CostForm({ modal, close, token, notify }) {
  const sites = modal.sites || [];
  const [f, setF] = useState({ siteId: '', category: '', description: '', amount: '', costDate: today() });
  const save = async () => {
    if (!f.category.trim() || !f.description.trim() || !(Number(f.amount) > 0) || !f.costDate) { notify('Enter a category, description, positive amount, and cost date.'); return; }
    if (f.costDate < today() && !window.confirm('The cost date is in the past. Are you sure you want to continue?')) return;
    try {
      await api('/project-costs', { method: 'POST', token, body: { ...f, siteId: f.siteId ? Number(f.siteId) : undefined, amount: Number(f.amount) } });
      await modal.reload?.();
      close();
      notify('Project cost recorded.');
    } catch (e) { notify(e.message) }
  };
  return <Modal title="Add project cost" onClose={close} actions={<>
    <FormButton onClick={close}>Cancel</FormButton>
    <FormButton primary onClick={save}>Save cost</FormButton>
  </>}>
    <Field label="Site">
      <select value={f.siteId} onChange={e => setF({ ...f, siteId: e.target.value })}>
        <option value="">Project-level cost</option>{sites.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
    </Field>
    <Field label="Category">
      <input value={f.category} onChange={e => setF({ ...f, category: e.target.value })} />
    </Field>
    <Field label="Description">
      <input value={f.description} onChange={e => setF({ ...f, description: e.target.value })} />
    </Field>
    <Field label="Amount (PKR)">
      <input type="number" value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} />
    </Field>
    <Field label="Cost date">
      <input type="date" value={f.costDate} onChange={e => { const v=e.target.value; if (v && v < today() && !window.confirm('This date is in the past. Are you sure you want to continue?')) return; setF({ ...f, costDate: v }); }} />
    </Field>
  </Modal>
}

export function CompletionForm({ modal, close, token, notify }) {
  const p = modal.project || {};
  const [value, setValue] = useState(String(p.completion_percentage ?? p.completionPercentage ?? 0));
  const [saving, setSaving] = useState(false);
  const save = async () => {
    const completionValue = Number(value);
    if (!p.id) { notify('Cannot update completion because the project record did not load. Close this window and reopen the project.'); return; }
    if (!Number.isFinite(completionValue) || completionValue < 0 || completionValue > 100) { notify('Completion must be a number from 0 to 100.'); return; }
    const startDate = String(p.start_date ?? p.startDate ?? '').slice(0, 10);
    const endDate = String(p.end_date ?? p.endDate ?? '').slice(0, 10);
    if (!startDate || !endDate || !p.client_id && !p.clientId || !p.name || !(Number(p.budget) > 0)) { notify('Project details are incomplete. Edit the project details first, then update completion.'); return; }
    setSaving(true);
    try {
      const nextStatus = (p.status === 'Completed' && completionValue < 100) ? 'Active' : ((completionValue === 100 && p.status === 'Active') ? 'Completed' : (p.status || 'Active'));
      const result = await api(`/projects/${p.id}`, { method: 'PUT', token, body: { name: p.name, clientId: Number(p.client_id ?? p.clientId), budget: Number(p.budget), startDate, endDate, status: nextStatus, completionPercentage: completionValue } });
      await modal.reload?.();
      close();
      notify(result?.message || 'Project completion updated successfully.');
    } catch (e) { notify(`Project completion was not saved: ${e.message}`); } finally { setSaving(false); }
  };
  return <Modal title="Update project completion" onClose={close} actions={<>
    <FormButton onClick={close}>Keep current</FormButton>
    <FormButton primary onClick={save}>{saving ? 'Saving…' : 'Save completion'}</FormButton>
  </>}>
    <Field label="Completion percentage">
      <input type="number" min="0" max="100" value={value} onChange={e => setValue(e.target.value)} />
    </Field>
    <div className="account-callout">
      <b>{p.name}</b>
      <span>Current completion: {pct(p.completion_percentage ?? p.completionPercentage)}%</span><span>Updating to: {pct(value)}%</span><small>Setting completion to 100% marks an Active project as Completed. Lowering a completed project below 100% reopens it as Active.</small>
    </div>
  </Modal>
}
