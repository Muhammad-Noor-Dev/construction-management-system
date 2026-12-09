import { useEffect, useMemo, useState } from 'react';
import { api, unwrap, nice } from '../lib/api';
import { hasPermission } from '../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section, FormButton } from '../components/WorkspaceUI';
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
