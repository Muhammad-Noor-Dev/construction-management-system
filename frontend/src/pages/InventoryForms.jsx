import { useEffect, useMemo, useState } from 'react';
import { api, unwrap, nice } from '../lib/api';
import { hasPermission } from '../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section, FormButton } from '../components/WorkspaceUI';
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
