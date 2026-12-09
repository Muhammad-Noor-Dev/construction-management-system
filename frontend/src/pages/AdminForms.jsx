import { useEffect, useMemo, useState } from 'react';
import { api, unwrap, nice } from '../lib/api';
import { hasPermission } from '../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section, FormButton } from '../components/WorkspaceUI';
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
export function SystemSettingForm({ modal, close, token, notify }) {
  const existing = modal.setting || {};
  const editing = Boolean(existing.id);
  const [f, setF] = useState({ key: existing.setting_key || '', value: existing.setting_value ?? '', description: existing.description || '' });
  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (!f.key.trim() || !f.value.trim()) { notify('Enter both a setting key and value.'); return; }
    setSaving(true);
    try {
      const body = { setting_key: f.key.trim(), setting_value: f.value, description: f.description.trim() || null };
      await api(editing ? `/system-settings/key/${encodeURIComponent(existing.setting_key)}` : '/system-settings', { method: editing ? 'PUT' : 'POST', token, body });
      await modal.onSaved?.(); close(); notify(editing ? 'System setting updated.' : 'System setting created.');
    } catch (e) { notify(`System setting was not saved: ${e.message}`); }
    finally { setSaving(false); }
  };
  return <Modal title={editing ? `Edit setting · ${existing.setting_key}` : 'Add system setting'} onClose={close} actions={<><FormButton onClick={close}>Cancel</FormButton><FormButton primary onClick={save}>{saving ? 'Saving…' : 'Save setting'}</FormButton></>}>
    <Field label="Setting key"><input value={f.key} disabled={editing} onChange={e => setF({ ...f, key: e.target.value })} placeholder="e.g. company_name" /></Field>
    <Field label="Setting value"><textarea value={f.value} onChange={e => setF({ ...f, value: e.target.value })} rows={3} /></Field>
    <Field label="Description"><textarea value={f.description} onChange={e => setF({ ...f, description: e.target.value })} rows={2} /></Field>
  </Modal>;
}
