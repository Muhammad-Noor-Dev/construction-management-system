import { useEffect, useMemo, useState } from 'react';
import { api, unwrap, nice } from '../lib/api';
import { hasPermission } from '../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section, FormButton } from '../components/WorkspaceUI';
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
