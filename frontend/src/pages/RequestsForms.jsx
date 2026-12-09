import { useEffect, useMemo, useState } from 'react';
import { api, unwrap, nice } from '../lib/api';
import { hasPermission } from '../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section, FormButton } from '../components/WorkspaceUI';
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
