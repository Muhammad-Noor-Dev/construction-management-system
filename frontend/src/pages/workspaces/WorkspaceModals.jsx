import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Building2, CalendarDays, CheckCircle2, ChevronRight, CircleDollarSign, Edit3, HardHat, MapPin, Package, Plus, Settings, Star, Truck, Users, X, Save, ClipboardList, AlertTriangle, RefreshCw, UserRound, ShieldCheck, FileText, Search, Check, Ban, RotateCcw, Eye, Pencil, Trash2, Download, Upload, Wallet, Receipt, Clock, Wrench, Boxes, Layers, Warehouse, UserCheck, UserX, Info, Lock, KeyRound } from 'lucide-react';
import { api, unwrap, nice } from '../../lib/api';
import { hasPermission } from '../../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section } from './shared';
import { ProjectModal } from './ProjectsWorkspace';
import { SystemSettingForm } from './AdminWorkspace';
export function FormButton({ onClick, children, primary = false }) {
  return <button type="button" className={primary ? 'primary' : 'secondary'} onClick={event => {
    if (primary) {
      const modal = event.currentTarget.closest('.biz-modal');
      const invalid = [...(modal?.querySelectorAll('input,select,textarea') || [])].find(field => field.required && !field.disabled && !field.checkValidity());
      if (invalid) { invalid.reportValidity(); invalid.focus(); return; }
    }
    onClick?.();
  }}>{children}</button>;
}

export function ModalRouter({ token, user, modal, setModal, notify }) {
  if (!modal) return null;
  const close = () => setModal(null);
  if (modal.type === 'notice') return <Modal title="Action failed" onClose={close} actions={<FormButton primary onClick={close}>Close</FormButton>}><div className="error">{modal.message}</div></Modal>;
  if (modal.type === 'userAccount') return <UserAccountForm modal={modal} close={close} token={token} notify={notify} />;
  if (modal.type === 'systemSetting') return <SystemSettingForm modal={modal} close={close} token={token} notify={notify} />;
  if (modal.type === 'project') return <ProjectModal key={`project-${modal.project?.id || 'new'}`} modal={modal} setModal={setModal} token={token} user={user} notify={notify} />;
  if (modal.type === 'site') return <SiteForm modal={modal} close={close} token={token} notify={notify} />;
  if (modal.type === 'siteMaterial') return <SiteMaterialForm key={`site-material-${modal.record?.id || modal.siteId}`} modal={modal} close={close} token={token} notify={notify} />;
  if (modal.type === 'contractor') return <ContractorForm modal={modal} close={close} token={token} notify={notify} />;
  if (modal.type === 'client') return <ClientForm modal={modal} close={close} token={token} notify={notify} />;
  if (modal.type === 'employee') return <EmployeeForm modal={modal} close={close} token={token} notify={notify} user={user} />;
  if (modal.type === 'warehouse') return <WarehouseForm modal={modal} close={close} token={token} notify={notify} />;
  if (modal.type === 'item') return <ItemForm modal={modal} close={close} token={token} notify={notify} />;
  if (modal.type === 'category') return <CategoryForm modal={modal} close={close} token={token} notify={notify} />;
  if (modal.type === 'materialRequest') return <MaterialRequestForm modal={modal} close={close} token={token} notify={notify} />;
  if (modal.type === 'contractorAssignment') return <ContractorAssignmentForm modal={modal} close={close} token={token} notify={notify} />;
  if (modal.type === 'employeeAssignment') return <EmployeeAssignmentForm modal={modal} close={close} token={token} notify={notify} />;
  if (modal.type === 'invoice') return <InvoiceForm modal={modal} close={close} token={token} notify={notify} />;
  if (modal.type === 'clientPayment') return <ClientPaymentForm modal={modal} close={close} token={token} notify={notify} setModal={setModal} />;
  if (modal.type === 'rating') return <RatingForm modal={modal} close={close} token={token} notify={notify} />;
  if (modal.type === 'contractorPayment') return <ContractorPaymentForm modal={modal} close={close} token={token} notify={notify} />;
  if (modal.type === 'cost') return <CostForm modal={modal} close={close} token={token} notify={notify} />;
  if (modal.type === 'completion') return <CompletionForm modal={modal} close={close} token={token} notify={notify} />;
  if (modal.type === 'stockReceive') return <StockForm modal={modal} close={close} token={token} notify={notify} mode="receive" />;
  if (modal.type === 'stockAdjustment') return <StockForm modal={modal} close={close} token={token} notify={notify} mode={modal.mode} />;
  return null;
}

export function UserAccountForm({ modal, close, token, notify }) {
  const employee = modal.employee || {};
  const existing = modal.user || {};
  const [f, setF] = useState({ fullName: existing.full_name || existing.fullName || employee.full_name || employee.fullName || '', email: existing.email || employee.email || '', password: '', roleId: String(existing.role_id ?? existing.roleId ?? ''), isActive: existing.is_active ?? existing.isActive ?? true });
  const [saving, setSaving] = useState(false);
  const editing = Boolean(existing.id);
  const roles = [{ id: 2, name: 'Management' }, { id: 3, name: 'Accounts' }, { id: 4, name: 'Project Manager' }, { id: 5, name: 'Supervisor' }, { id: 6, name: 'Store Manager' }, ...(editing && Number(f.roleId) === 1 ? [{ id: 1, name: 'Admin' }] : [])];
  const save = async () => {
    if (f.fullName.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()) || !f.roleId) { notify('Enter a valid name, email, and system role.'); return; }
    if (editing && (existing.role_name || existing.role) === 'Admin' && !f.isActive) { notify('Admin accounts cannot be disabled.'); return; }
    if ((!editing || f.password) && (f.password.length < 8 || !/[A-Z]/.test(f.password))) { notify('Password must be at least 8 characters and contain one uppercase letter.'); return; }
    setSaving(true);
    try {
      const body = { fullName: f.fullName.trim(), email: f.email.trim(), roleId: Number(f.roleId), isActive: Boolean(f.isActive) };
      if (!editing) body.password = f.password;
      await api(editing ? `/users/${existing.id}` : '/users', { method: editing ? 'PUT' : 'POST', token, body });
      if (editing && f.password) await api(`/users/${existing.id}/password`, { method: 'PATCH', token, body: { password: f.password } });
      await modal.onCreated?.();
      close(); notify(editing ? 'System account updated.' : 'System account created. Share the login securely with the staff member.');
    } catch (e) { notify(`System account was not saved: ${e.message}`); } finally { setSaving(false); }
  };
  return <Modal title={editing ? `Edit account · ${existing.full_name || existing.fullName || existing.email}` : employee.id ? `Create login for ${employee.full_name || employee.fullName || 'employee'}` : 'Create system account'} onClose={close} actions={<><FormButton onClick={close}>Cancel</FormButton><FormButton primary onClick={save}>{saving ? 'Saving…' : editing ? 'Save account' : 'Create account'}</FormButton></>}>
    <div className="account-callout"><b>{editing ? 'Account settings' : 'Account access'}</b><span>{editing ? 'Update identity details, role, active status, and optionally set a new password. The existing password is never displayed.' : 'This creates a login identity, not an employee-to-user database link. Admin accounts are not offered for new staff accounts.'}</span></div>
    <Field label="Full name"><input value={f.fullName} onChange={e=>setF({...f,fullName:e.target.value})} autoComplete="name" /></Field>
    <Field label="Login email"><input type="email" value={f.email} onChange={e=>setF({...f,email:e.target.value})} autoComplete="email" /></Field>
    <Field label={editing ? 'New password (optional)' : 'Temporary password'}><input type="password" required={!editing} value={f.password} onChange={e=>setF({...f,password:e.target.value})} autoComplete="new-password" /><small>{editing ? 'Leave blank to keep the current password. If set, use at least 8 characters and one uppercase letter.' : 'At least 8 characters and one uppercase letter.'}</small></Field>
    <Field label="System role"><select required value={f.roleId} onChange={e=>setF({...f,roleId:e.target.value})}><option value="">Choose role based on duties</option>{roles.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></Field>
    {editing && (existing.role_name || existing.role) === 'Admin' ? <div className="account-callout"><b>Protected Admin account</b><span>Admin accounts cannot be disabled. This safeguard is enforced by the backend.</span></div> : editing && <Field label="Account status"><select value={String(f.isActive)} onChange={e=>setF({...f,isActive:e.target.value==='true'})}><option value="true">Active — can sign in</option><option value="false">Disabled — sign-in blocked</option></select></Field>}
  </Modal>;
}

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

export function ClientForm({ modal, close, token, notify }) {
  const x = modal.client || {};
  const [f, setF] = useState({ name: x.name || '', email: x.email || '', phone: x.phone || '', address: x.address || '' });
  const save = async () => {
    if (!isValidPakistaniPhone(f.phone)) { notify('Enter a valid Pakistani mobile number (03XXXXXXXXX or +923XXXXXXXXX).'); return; }
    try {
      await api(x.id ? `/clients/${x.id}` : '/clients', { method: x.id ? 'PUT' : 'POST', token, body: { ...f, email: f.email.trim() || null } });
      await modal.reload?.();
      close();
      notify('Client saved.')
    } catch (e) { notify(e.message) }
  };
  return <Modal title={x.id ? 'Edit client' : 'New client'} onClose={close} actions={<>
    <FormButton onClick={close}>Cancel</FormButton>
    <FormButton primary onClick={save}>Save client</FormButton>
  </>}>
    <Field label="Name">
      <input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
    </Field>
    <Field label="Email">
      <input value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />
    </Field>
    <Field label="Phone">
      <input value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} />
    </Field>
    <Field label="Address">
      <textarea value={f.address} onChange={e => setF({ ...f, address: e.target.value })} />
    </Field>
  </Modal>
}

export function ContractorForm({ modal, close, token, notify }) {
  const x = modal.contractor || {};
  const [f, setF] = useState({ name: x.name || '', specialization: x.specialization || '', phone: x.phone || '', email: x.email || '', address: x.address || '' });
  const save = async () => {
    if (!isValidPakistaniPhone(f.phone)) { notify('Enter a valid Pakistani mobile number (03XXXXXXXXX or +923XXXXXXXXX).'); return; }
    try {
      await api(x.id ? `/contractors/${x.id}` : '/contractors', { method: x.id ? 'PUT' : 'POST', token, body: { ...f, email: f.email.trim() || undefined } });
      await modal.reload?.();
      close();
      notify('Contractor saved.')
    } catch (e) { notify(e.message) }
  };
  return <Modal title={x.id ? 'Edit contractor' : 'New contractor'} onClose={close} actions={<>
    <FormButton onClick={close}>Cancel</FormButton>
    <FormButton primary onClick={save}>Save contractor</FormButton>
  </>}>
    <Field label="Name">
      <input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
    </Field>
    <Field label="Specialization">
      <input value={f.specialization} onChange={e => setF({ ...f, specialization: e.target.value })} />
    </Field>
    <Field label="Phone">
      <input value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} />
    </Field>
    <Field label="Email">
      <input value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />
    </Field>
    <Field label="Address">
      <textarea value={f.address} onChange={e => setF({ ...f, address: e.target.value })} />
    </Field>
  </Modal>
}

export function EmployeeForm({ modal, close, token, notify, user }) {
  const x = modal.employee || {};
  const [f, setF] = useState({ fullName: x.full_name || x.fullName || '', cnic: x.cnic || '', phone: x.phone || '', email: x.email || '', address: x.address || '', jobTitle: x.job_title || x.jobTitle || '', paymentType: x.payment_type || x.paymentType || 'Monthly Salaried', monthlyGross: x.monthly_gross ?? x.monthlyGross ?? '', dailyRate: x.daily_rate ?? x.dailyRate ?? '', hireDate: String(x.hire_date || x.hireDate || '').slice(0,10) });
  const [createLogin, setCreateLogin] = useState(false);
  const [login, setLogin] = useState({ password: '', roleId: '' });
  const [saving, setSaving] = useState(false);
  const roles = [{ id: 2, name: 'Management' }, { id: 3, name: 'Accounts' }, { id: 4, name: 'Project Manager' }, { id: 5, name: 'Supervisor' }, { id: 6, name: 'Store Manager' }];
  const save = async () => {
    if (f.fullName.trim().length < 2 || !f.cnic.trim() || !f.jobTitle.trim()) { notify('Enter a full name, CNIC, and job title.'); return; }
    if (!isValidPakistaniCnic(f.cnic)) { notify('Enter a valid 13-digit Pakistani CNIC in XXXXX-XXXXXXX-X format.'); return; }
    if (!isValidPakistaniPhone(f.phone)) { notify('Enter a valid Pakistani mobile number (03XXXXXXXXX or +923XXXXXXXXX).'); return; }
    if (f.paymentType === 'Monthly Salaried' && !(Number(f.monthlyGross) > 0) || f.paymentType === 'Daily Rate' && !(Number(f.dailyRate) > 0)) { notify('Enter a salary or daily rate greater than zero for the selected payment type.'); return; }
    if (createLogin && (!f.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email) || login.password.length < 8 || !/[A-Z]/.test(login.password) || !login.roleId)) { notify('For the login, enter a valid email, password of at least 8 characters with one uppercase letter, and a system role.'); return; }
    if (f.hireDate < today() && !window.confirm('The hire date is in the past. Are you sure you want to continue?')) return;
    setSaving(true);
    try {
      if (createLogin) {
        const existingUsers = unwrap(await api('/users', { token }));
        if (existingUsers.some(account => String(account.email || '').toLowerCase() === f.email.trim().toLowerCase())) { notify('A login already exists for this email. The employee record was not changed; edit the existing login in Administration.'); return; }
      }
      await api(x.id ? `/employees/${x.id}` : '/employees', { method: x.id ? 'PUT' : 'POST', token, body: { ...f, email: f.email.trim() || null, phone: f.phone.trim() || null, address: f.address.trim() || null, hireDate: f.hireDate || null, monthlyGross: f.paymentType === 'Monthly Salaried' ? Number(f.monthlyGross || 0) : null, dailyRate: f.paymentType === 'Daily Rate' ? Number(f.dailyRate || 0) : null } });
      if (createLogin) {
        try { await api('/users', { method: 'POST', token, body: { fullName: f.fullName.trim(), email: f.email.trim(), password: login.password, roleId: Number(login.roleId), isActive: true } }); }
        catch (accountError) { await modal.reload?.(); close(); notify(`Employee was saved, but the login was not created: ${accountError.message}. The employee record is saved; edit the employee again and retry after resolving the account error.`); return; }
      }
      await modal.reload?.();
      close();
      notify(createLogin ? 'Employee saved and system login created. The login is a separate account record; the current schema does not link it to the employee.' : 'Employee saved successfully.');
    } catch (e) { notify(`Employee was not saved: ${e.message}`); } finally { setSaving(false); }
  };
  return <Modal title={x.id ? 'Edit employee' : 'New employee'} onClose={close} actions={<>
    <FormButton onClick={close}>Cancel</FormButton>
    <FormButton primary onClick={save}>{saving ? 'Saving…' : x.id ? 'Save changes' : 'Create employee'}</FormButton>
  </>}>
    <Field label="Full name">
      <input value={f.fullName} onChange={e => setF({ ...f, fullName: e.target.value })} />
    </Field>
    <Field label="CNIC">
      <input inputMode="numeric" maxLength={15} placeholder="XXXXX-XXXXXXX-X" value={f.cnic} onChange={e => setF({ ...f, cnic: normalizeCnicInput(e.target.value) })} />
    </Field>
    <Field label="Phone">
      <input value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} />
    </Field>
    <Field label="Email (optional unless creating login)">
      <input type="email" required={createLogin} value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />
    </Field>
    <Field label="Job title">
      <input value={f.jobTitle} onChange={e => setF({ ...f, jobTitle: e.target.value })} />
    </Field>
    <Field label="Payment type">
      <select value={f.paymentType} onChange={e => setF({ ...f, paymentType: e.target.value, monthlyGross: '', dailyRate: '' })}>
        <option>Monthly Salaried</option>
        <option>Daily Rate</option>
      </select>
    </Field>
    <Field label={f.paymentType === 'Monthly Salaried' ? 'Monthly gross (PKR)' : 'Daily rate (PKR)'}>
      <input type="number" min="0.01" step="0.01" value={f.paymentType === 'Monthly Salaried' ? f.monthlyGross : f.dailyRate} onChange={e => setF({ ...f, [f.paymentType === 'Monthly Salaried' ? 'monthlyGross' : 'dailyRate']: e.target.value })} />
    </Field>
    <Field label="Hire date (optional)">
      <input type="date" value={f.hireDate} onChange={e => { const v=e.target.value; if (v && v < today() && !window.confirm('This date is in the past. Are you sure you want to continue?')) return; setF({ ...f, hireDate: v }); }} />
    </Field>
    <Field label="Address (optional)">
      <textarea value={f.address} onChange={e => setF({ ...f, address: e.target.value })} />
    </Field>
    {user?.role === 'Admin' && <div className="full-field account-create-box">
      <b>System login access</b><p className="muted">Should this employee also be able to sign in to the CMS?</p>
      <label className="inline-check"><input type="checkbox" checked={createLogin} onChange={e=>setCreateLogin(e.target.checked)} /> Yes, create a system login now</label>
      {createLogin && <div className="form-grid nested-form-grid">
        <Field label="Temporary password"><input type="password" value={login.password} onChange={e=>setLogin({...login,password:e.target.value})} autoComplete="new-password" /><small>At least 8 characters and one uppercase letter.</small></Field>
        <Field label="System role"><select value={login.roleId} onChange={e=>setLogin({...login,roleId:e.target.value})}><option value="">Choose role based on duties</option>{roles.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></Field>
        <div className="full-field muted">The account will use the employee email above. The current schema stores employee and login records separately, so this workflow creates both records but cannot create a direct database relationship.</div>
      </div>}
    </div>}
  </Modal>
}

export function WarehouseForm({ modal, close, token, notify }) {
  const x = modal.warehouse || {};
  const [f, setF] = useState({ name: x.name || '', location: x.location || '' });
  const save = async () => {
    try {
      await api(x.id ? `/warehouses/${x.id}` : '/warehouses', { method: x.id ? 'PUT' : 'POST', token, body: f });
      await modal.reload?.();
      close();
      notify('Warehouse saved.')
    } catch (e) { notify(e.message) }
  };
  return <Modal title={x.id ? 'Edit warehouse' : 'New warehouse'} onClose={close} actions={<>
    <FormButton onClick={close}>Cancel</FormButton>
    <FormButton primary onClick={save}>Save warehouse</FormButton>
  </>}>
    <Field label="Warehouse name">
      <input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
    </Field>
    <Field label="Location">
      <input value={f.location} onChange={e => setF({ ...f, location: e.target.value })} />
    </Field>
  </Modal>
}

export function ItemForm({ modal, close, token, notify }) {
  const x = modal.item || {};
  const [f, setF] = useState({ name: x.name || '', unit: x.unit || '', category_id: x.category_id || '', threshold: x.threshold || 0, unit_cost: x.unit_cost || 0 });
  const cats = modal.categories || [];
  const save = async () => {
    try {
      await api(x.id ? `/inventory-items/${x.id}` : '/inventory-items', { method: x.id ? 'PUT' : 'POST', token, body: { ...f, category_id: Number(f.category_id), threshold: Number(f.threshold), unit_cost: Number(f.unit_cost) } });
      await modal.reload?.();
      close();
      notify('Inventory item saved.')
    } catch (e) { notify(e.message) }
  };
  return <Modal title={x.id ? 'Edit item' : 'New inventory item'} onClose={close} actions={<>
    <FormButton onClick={close}>Cancel</FormButton>
    <FormButton primary onClick={save}>Save item</FormButton>
  </>}>
    <Field label="Item name">
      <input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
    </Field>
    <Field label="Unit">
      <input value={f.unit} onChange={e => setF({ ...f, unit: e.target.value })} />
    </Field>
    <Field label="Category">
      <select value={f.category_id} onChange={e => setF({ ...f, category_id: e.target.value })}>
        <option value="">Select category</option>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
    </Field>
    <Field label="Low-stock threshold">
      <input type="number" value={f.threshold} onChange={e => setF({ ...f, threshold: e.target.value })} />
    </Field>
    <Field label="Unit cost">
      <input type="number" value={f.unit_cost} onChange={e => setF({ ...f, unit_cost: e.target.value })} />
    </Field>
  </Modal>
}

export function CategoryForm({ modal, close, token, notify }) {
  const x = modal.category || {};
  const [name, setName] = useState(x.name || '');
  const save = async () => {
    if (!name.trim()) {
      notify('Category name is required.');
      return
    }
    try {
      await api(x.id ? `/inventory-categories/${x.id}` : '/inventory-categories', { method: x.id ? 'PUT' : 'POST', token, body: { name: name.trim() } });
      await modal.reload?.();
      close();
      notify(x.id ? 'Category updated.' : 'Category created.')
    } catch (e) { notify(e.message) }
  };
  return <Modal title={x.id ? 'Edit inventory category' : 'Add inventory category'} onClose={close} actions={<>
    <FormButton onClick={close}>Cancel</FormButton>
    <FormButton primary onClick={save}>Save category</FormButton>
  </>}>
    <Field label="Category name">
      <input value={name} onChange={e => setName(e.target.value)} />
    </Field>
  </Modal>
}

export function MaterialRequestForm({ modal, close, token, notify }) {
  const items = modal.items || [];
  const stockRows = useRows('/warehouse-stock', token).rows;
  const sites = modal.sites || [];
  const warehouses = modal.warehouses || [];
  const [f, setF] = useState({ siteId: modal.siteId ? String(modal.siteId) : '', warehouseId: modal.warehouseId ? String(modal.warehouseId) : '', itemId: '', quantity: '' });
  const selectedWarehouseId = modal.warehouseId || f.warehouseId;
  const available = Number(stockRows.find(x => Number(x.warehouse_id) === Number(selectedWarehouseId) && Number(x.item_id) === Number(f.itemId))?.quantity || 0);
  const save = async () => {
    const q = Number(f.quantity);
    if (!f.siteId || !f.itemId || !Number.isInteger(q) || q <= 0) {
      notify('Select a site, item and positive quantity.');
      return
    }
    if (q > available) { notify(`Requested quantity exceeds available stock (${available}).`); return; }
    let requestId = null;
    try {
      const warehouseId = Number(selectedWarehouseId);
      if (!warehouseId) { notify('Select a source warehouse.'); return; }
      const req = unwrap(await api('/material-issuance-requests', { method: 'POST', token, body: { site_id: Number(f.siteId), warehouse_id: warehouseId } }));
      requestId = req?.id || req?.data?.id;
      if (!requestId) throw new Error('Material request was created but its ID was not returned.');
      await api('/material-issuance-items', { method: 'POST', token, body: { request_id: Number(requestId), item_id: Number(f.itemId), quantity: q } });
      await api(`/material-issuance-requests/${requestId}/submit`, { method: 'PATCH', token });
      close();
      notify('Material request passed the stock check and was submitted for approval.');
      modal.onSaved?.()
    } catch (e) {
      if (requestId) {
        close();
        modal.onSaved?.();
        notify(`Draft request #${requestId} was saved but not submitted: ${e.message}. You can retry submission from Material Requests after checking stock.`);
      } else notify(e.message);
    }
  };
  return <Modal title="Request material from warehouse" onClose={close} actions={<>
    <FormButton onClick={close}>Cancel</FormButton>
    <FormButton primary onClick={save}>Submit request</FormButton>
  </>}>
    {!modal.warehouseId && <Field label="Source warehouse"><select value={f.warehouseId} onChange={e => setF({ ...f, warehouseId: e.target.value, itemId: '' })}><option value="">Select warehouse</option>{warehouses.map(w=><option key={w.id} value={w.id}>{w.name} · {w.location || 'Location not set'}</option>)}</select></Field>}
    <Field label="Destination site">
      <select value={f.siteId} onChange={e => setF({ ...f, siteId: e.target.value })}>
        <option value="">Select site</option>{sites.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
    </Field>
    <Field label="Inventory item">
      <select value={f.itemId} disabled={!selectedWarehouseId} onChange={e => setF({ ...f, itemId: e.target.value, quantity: '' })}>
        <option value="">{selectedWarehouseId ? 'Select item' : 'Select a warehouse first'}</option>{items.map(i => <option key={i.id} value={i.id}>{i.name} • {i.unit || 'unit'} • available {stockRows.find(x => Number(x.warehouse_id) === Number(selectedWarehouseId) && Number(x.item_id) === Number(i.id))?.quantity || 0}</option>)}</select>
    </Field>
    <Field label="Quantity">
      <input type="number" min="1" max={available || undefined} step="1" value={f.quantity} onChange={e => setF({ ...f, quantity: e.target.value })} />
    </Field>
    <div className="account-callout">
      <span>Stock is deducted only after approval.</span>
    </div>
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

export function StockForm({ modal, close, token, notify, mode }) {
  const items = modal.items || [];
  const stock = modal.stock || [];
  const [f, setF] = useState({ itemId: '', quantity: '', supplierName: '', reference: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const available = Number(stock.find(x => Number(x.warehouse_id) === Number(modal.warehouseId) && Number(x.item_id) === Number(f.itemId))?.quantity || 0);
  const endpoint = mode === 'receive' ? '/completion/inventory/receive' : `/completion/inventory/${mode}`;
  const save = async () => {
    if (!f.itemId || !Number.isInteger(Number(f.quantity)) || Number(f.quantity) <= 0) { notify('Select an item and enter a positive whole-number quantity.'); return; }
    if (mode === 'receive' && f.supplierName.trim().length < 2) { notify('Enter the supplier name.'); return; }
    if (mode !== 'receive' && Number(f.quantity) > available) { notify(`Quantity exceeds available stock (${available}).`); return; }
    setSaving(true);
    try {
      await api(endpoint, { method: 'POST', token, body: { ...f, supplierName: mode === 'receive' ? f.supplierName.trim() : undefined, warehouseId: Number(modal.warehouseId), itemId: Number(f.itemId), quantity: Number(f.quantity) } });
      await modal.onSaved?.();
      close();
      notify(`${mode === 'receive' ? 'Stock received' : mode === 'damage' ? 'Damage recorded' : 'Waste recorded'} successfully.`)
    } catch (e) { notify(e.message) } finally { setSaving(false); }
  };
  return <Modal title={mode === 'receive' ? 'Receive stock' : mode === 'damage' ? 'Record damaged material' : 'Record waste'} onClose={close} actions={<>
    <FormButton onClick={close}>Cancel</FormButton>
    <FormButton primary onClick={save}>{saving ? 'Saving…' : 'Save movement'}</FormButton>
  </>}>
    <Field label="Item">
      <select value={f.itemId} onChange={e => setF({ ...f, itemId: e.target.value })}>
        <option value="">Select item</option>{items.map(i => <option key={i.id} value={i.id}>{i.name} • {i.unit || 'unit'}{mode !== 'receive' ? ` • available ${stock.find(x => Number(x.warehouse_id) === Number(modal.warehouseId) && Number(x.item_id) === Number(i.id))?.quantity || 0}` : ''}</option>)}</select>
    </Field>
    <Field label="Quantity">
      <input type="number" min="1" max={mode !== 'receive' ? available || undefined : undefined} value={f.quantity} onChange={e => setF({ ...f, quantity: e.target.value })} />
    </Field>
    {mode === 'receive' && <Field label="Supplier name">
      <input value={f.supplierName} onChange={e => setF({ ...f, supplierName: e.target.value })} placeholder="Enter supplier or vendor name" />
    </Field>}
    <Field label="Reference">
      <input value={f.reference} onChange={e => setF({ ...f, reference: e.target.value })} />
    </Field>
    <Field label="Notes">
      <textarea value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} />
    </Field>
  </Modal>
}

export function AccountCallout() { return null }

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

export function RatingForm({ modal, close, token, notify }) {
  const projects = modal.projects || [];
  const [f, setF] = useState({ contractorId: modal.contractorId || '', projectId: '', rating: 5, comment: '' });
  const save = async () => {
    try {
      await api('/contractor-ratings', { method: 'POST', token, body: { ...f, contractorId: Number(f.contractorId), projectId: Number(f.projectId), rating: Number(f.rating) } });
      await modal.onSaved?.();
      close();
      notify('Contractor rating saved.')
    } catch (e) { notify(e.message) }
  };
  return <Modal title="Rate contractor" onClose={close} actions={<>
    <FormButton onClick={close}>Cancel</FormButton>
    <FormButton primary onClick={save}>Save rating</FormButton>
  </>}>
    <Field label="Project">
      <select value={f.projectId} onChange={e => setF({ ...f, projectId: e.target.value, amount: '' })} disabled={!f.contractorId}>
        <option value="">Select project</option>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
    </Field>
    <Field label="Rating">
      <select value={f.rating} onChange={e => setF({ ...f, rating: e.target.value })}>{[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n} / 5</option>)}</select>
    </Field>
    <Field label="Comment">
      <textarea value={f.comment} onChange={e => setF({ ...f, comment: e.target.value })} />
    </Field>
  </Modal>
}