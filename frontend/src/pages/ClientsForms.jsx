import { useEffect, useMemo, useState } from 'react';
import { api, unwrap, nice } from '../lib/api';
import { hasPermission } from '../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section, FormButton } from '../components/WorkspaceUI';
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
