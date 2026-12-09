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
