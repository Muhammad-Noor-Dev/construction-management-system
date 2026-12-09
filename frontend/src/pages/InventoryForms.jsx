import { useEffect, useMemo, useState } from 'react';
import { api, unwrap, nice } from '../lib/api';
import { hasPermission } from '../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section, FormButton } from '../components/WorkspaceUI';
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
