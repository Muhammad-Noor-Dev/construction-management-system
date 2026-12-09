import { useEffect, useMemo, useState } from 'react';
import { api, unwrap, nice } from '../lib/api';
import { hasPermission } from '../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section, FormButton } from '../components/WorkspaceUI';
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
