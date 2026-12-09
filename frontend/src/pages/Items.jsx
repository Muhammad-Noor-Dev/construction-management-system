import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Building2, CalendarDays, CheckCircle2, ChevronRight, CircleDollarSign, Edit3, HardHat, MapPin, Package, Plus, Settings, Star, Truck, Users, X, Save, ClipboardList, AlertTriangle, RefreshCw, UserRound, ShieldCheck, FileText, Search, Check, Ban, RotateCcw, Eye, Pencil, Trash2, Download, Upload, Wallet, Receipt, Clock, Wrench, Boxes, Layers, Warehouse, UserCheck, UserX, Info, Lock, KeyRound } from 'lucide-react';
import { api, unwrap, nice } from '../lib/api';
import { hasPermission } from '../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section } from '../components/WorkspaceUI';
import { useModuleState } from '../components/WorkspaceUI';
import { WarehouseForm, ItemForm, CategoryForm, StockForm } from './InventoryForms';
import { MaterialRequestForm } from './RequestsForms';
export function WarehousesHome({ token, user, search, open, setModal }) {
  const [viewMode, setViewMode] = useState('grid');
  const { rows, loading, error, reload } = useRows('/warehouses', token);
  const list = rows.filter(x => JSON.stringify(x).toLowerCase().includes(search.toLowerCase()));
  return <div className="page biz-page">
    <WorkspaceHeader eyebrow="WAREHOUSE CONTROL" title="Warehouses" action={<div className="head-actions"><ViewToggle value={viewMode} onChange={setViewMode} />{hasPermission(user, 'warehouses', 'write') && <button className="primary" onClick={() => setModal({ type: 'warehouse', reload })}>
      <Plus size={16} /> New warehouse</button>}</div>}>
      <p className="muted">Choose a warehouse to see its stock, movements, receiving and damage/waste actions.</p>
    </WorkspaceHeader>{error && <div className="error">{error}</div>}{loading ? <div className="loading">Loading warehouses…</div> : <div className={viewMode === 'grid' ? 'biz-grid' : 'biz-list'}>{list.map(w => <Card key={w.id} icon={Truck} title={w.name} subtitle={w.location || 'Location not set'} onClick={() => open('warehouse', w.id)} actions={hasPermission(user, 'warehouses', 'write') ? <button className="secondary small-btn" onClick={() => setModal({ type: 'warehouse', warehouse: w, reload })}>Edit</button> : null} />)}</div>}</div>
}

export function WarehouseDetail({ token, user, id, back, setModal, notify }) {
  const [stockViewMode, setStockViewMode] = useState('grid');
  const warehouseState = useRows(`/warehouses/${id}`, token);
  const warehouseListState = useRows('/warehouses', token);
  const wh = warehouseState.data?.id
    ? warehouseState.data
    : warehouseListState.rows.find(warehouse => Number(warehouse.id) === Number(id)) || null;
  const stockState = useRows('/warehouse-stock', token);
  const stock = stockState.rows.filter(x => Number(x.warehouse_id) === Number(id));
  const itemsState = useRows('/inventory-items', token);
  const items = itemsState.rows;
  const txState = useRows('/inventory-transactions', token);
  const tx = txState.rows.filter(x => Number(x.warehouse_id) === Number(id));
  const sites = useRows('/sites', token).rows;
  const requests = useRows('/material-issuance-requests', token);
  const canWrite = hasPermission(user, 'transactions', 'write');
  const canRequest = hasPermission(user, 'issuances', 'write');
  const canApprove = user?.role === 'Admin' || user?.role === 'Store Manager';
  async function reviewRequest(req, action) {
    try {
      if (action === 'approve') await api(`/completion/issuances/${req.id}/approve`, { method: 'POST', token }); else {
        const reason = prompt('Rejection reason');
        if (!reason?.trim()) return;
        await api(`/completion/issuances/${req.id}/reject`, { method: 'POST', token, body: { rejectionReason: reason } })
      }
      requests.reload();
      notify(action === 'approve' ? 'Material request approved.' : 'Material request rejected.')
    } catch (e) { notify(e.message) }
  }
  if (warehouseState.loading || warehouseListState.loading) return <div className="page biz-page"><WorkspaceHeader back={back} eyebrow="WAREHOUSE WORKSPACE" title="Opening warehouse…" /><div className="loading">Loading warehouse details and stock…</div></div>;
  if (!wh && (warehouseState.error || warehouseListState.error)) return <div className="page biz-page"><WorkspaceHeader back={back} eyebrow="WAREHOUSE WORKSPACE" title="Warehouse unavailable" /><div className="error">{warehouseState.error || warehouseListState.error}</div><button className="secondary" onClick={back}>Back to warehouses</button></div>;
  if (!wh) return <div className="page biz-page"><WorkspaceHeader back={back} eyebrow="WAREHOUSE WORKSPACE" title="Warehouse not found" /><p className="muted">This warehouse may have been removed or is not accessible to your account.</p><button className="secondary" onClick={back}>Back to warehouses</button></div>;
  return <div className="page biz-page">
    <WorkspaceHeader back={back} eyebrow="WAREHOUSE WORKSPACE" title={wh?.name || 'Warehouse'} action={hasPermission(user, 'warehouses', 'write') && <button className="secondary" onClick={() => setModal({ type: 'warehouse', warehouse: wh, reload: warehouseListState.reload })}><Edit3 size={15}/> Edit warehouse</button>}>
      <p className="muted">Stock, receiving, material requests, approvals and movement history are kept together.</p>
    </WorkspaceHeader>
    <div className="action-row">{hasPermission(user, 'items', 'write') && <button className="secondary" onClick={() => setModal({
      type: 'stockReceive', warehouseId: id, items, stock, token, notify, onSaved: async () => { await Promise.all([stockState.reload(), txState.reload()]); }
    })}>
      <Plus size={15} /> Receive stock</button>}{canRequest && <button className="primary" onClick={() => setModal({ type: 'materialRequest', warehouseId: id, items, sites, token, notify, onSaved: requests.reload })}>
        <ArrowUpRight size={15} /> Request stock out</button>}{canWrite && <>
          <button className="secondary" onClick={() => setModal({
            type: 'stockAdjustment', warehouseId: id, items, stock, mode: 'damage', token, notify, onSaved: () => {
              stockState.reload();
              txState.reload()
            }
          })}>Record damage</button>
          <button className="secondary" onClick={() => setModal({
            type: 'stockAdjustment', warehouseId: id, items, stock, mode: 'waste', token, notify, onSaved: () => {
              stockState.reload();
              txState.reload()
            }
          })}>Record waste</button>
        </>}</div>
    <div className="two-col">
      <Section title="Current stock" eyebrow="INVENTORY" action={<ViewToggle value={stockViewMode} onChange={setStockViewMode} />}>{stock.length ? <div className={stockViewMode === 'grid' ? 'biz-grid compact-grid' : 'biz-list'}>{stock.map(s => {
        const i = items.find(x => Number(x.id) === Number(s.item_id));
        return <Card key={s.id} icon={Package} title={i?.name || 'Item'} subtitle={`${s.quantity} ${i?.unit || 'units'}`} meta={[Number(s.quantity) <= Number(i?.threshold || 0) ? 'LOW STOCK' : 'In stock']} />
      })}</div> : <div className="inline-empty">No stock in this warehouse.</div>}</Section>
      <Section title="Pending material requests" eyebrow="APPROVALS">
        <div className="stack-list">{requests.rows.filter(r => Number(r.warehouse_id) === Number(id) && r.status === 'Pending').map(r => <div className="list-row" key={r.id}>
          <div>
            <b>Request #{r.id}</b>
            <span>{r.site_name || sites.find(s => Number(s.id) === Number(r.site_id))?.name || 'Site'} • requested {r.requested_at?.slice(0, 10) || '—'}</span>
          </div>{canApprove && <div className="action-row">
            <button className="secondary small-btn" onClick={() => reviewRequest(r, 'reject')}>Reject</button>
            <button className="primary small-btn" onClick={() => reviewRequest(r, 'approve')}>Approve</button>
          </div>}</div>)}</div>{!requests.loading && !requests.rows.filter(r => Number(r.warehouse_id) === Number(id) && r.status === 'Pending').length && <div className="inline-empty">No pending requests.</div>}</Section>
    </div>
    <Section title="Movement history" eyebrow="TRACEABILITY">
      <div className="biz-table">
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Type</th>
              <th>Qty</th>
              <th>Supplier</th>
              <th>Reference</th>
              <th>Site</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>{tx.slice(0, 30).map(t => <tr key={t.id}>
            <td>{t.item_name || items.find(i => Number(i.id) === Number(t.item_id))?.name || 'Item'}</td>
            <td>{t.transaction_type}</td>
            <td>{t.quantity}</td>
            <td>{t.supplier_name || '—'}</td>
            <td>{t.reference || '—'}</td>
            <td>{t.site_name || '—'}</td>
            <td>{t.transaction_date?.slice(0, 10) || t.created_at?.slice(0, 10) || '—'}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </Section>
  </div>
}

export function InventoryHome({ token, user, search, open, setModal, notify }) {
  const [viewMode, setViewMode] = useState('grid');
  const items = useRows('/inventory-items', token);
  const cats = useRows('/inventory-categories', token);
  const stock = useRows('/warehouse-stock', token);
  const list = items.rows.filter(x => JSON.stringify(x).toLowerCase().includes(search.toLowerCase()));
  const canWrite = hasPermission(user, 'items', 'write');
  return <div className="page biz-page">
    <WorkspaceHeader eyebrow="MATERIAL CONTROL" title="Inventory" action={<div className="head-actions"><ViewToggle value={viewMode} onChange={setViewMode} />
      {canWrite && <button className="primary" onClick={() => setModal({ type: 'item', categories: cats.rows, reload: items.reload })}>
        <Plus size={16} /> New item</button>}
      {canWrite && <button className="secondary" onClick={() => setModal({ type: 'category', reload: cats.reload })}>
        <Plus size={16} /> Add category</button>}
    </div>}>
      <p className="muted">Manage categories and inventory items, then open an item to see stock by warehouse and movement history.</p>
    </WorkspaceHeader>
    {items.error && <div className="error">{items.error}</div>}{cats.error && <div className="error">Categories: {cats.error}</div>}
    <Section title="Inventory categories" eyebrow={`${cats.rows.length} CATEGORIES`}>
      <div className={viewMode === 'grid' ? "biz-grid compact-grid" : "biz-list"}>{cats.rows.map(c => <Card key={c.id} icon={Package} title={c.name} meta={[`Category #${c.id}`]} actions={canWrite && <>
        <button className="secondary small-btn" onClick={() => setModal({ type: 'category', category: c, reload: cats.reload })}>Edit</button>
        <button className="secondary small-btn" onClick={async e => {
          e.stopPropagation();
          if (confirm(`Delete ${c.name}?`)) {
            try {
              await api(`/inventory-categories/${c.id}`, { method: 'DELETE', token });
              cats.reload();
              notifyCategory(setModal, 'Category deleted.')
            } catch (err) { notify(err.message) }
          }
        }}>Delete</button>
      </>} />)}</div>{!cats.loading && !cats.rows.length && <div className="inline-empty">No categories yet. Add a category before creating an item.</div>}</Section>
    <Section title="Inventory items" eyebrow={`${list.length} ITEMS`}>{items.loading ? <div className="loading">Loading inventory…</div> : <div className={viewMode === 'grid' ? "biz-grid" : "biz-list"}>{list.map(i => {
      const q = stock.rows.filter(s => Number(s.item_id) === Number(i.id)).reduce((a, s) => a + Number(s.quantity || 0), 0);
      return <Card key={i.id} icon={Package} title={i.name} subtitle={`${i.unit || 'unit'} • ${cats.rows.find(c => Number(c.id) === Number(i.category_id))?.name || 'Category not set'}`} meta={[`Stock ${q}`, `Threshold ${i.threshold || 0}`]} onClick={() => open('item', i.id)} actions={canWrite ? <button className="secondary small-btn" onClick={() => setModal({ type: 'item', item: i, categories: cats.rows, reload: items.reload })}>Edit</button> : null} />
    })}</div>}{!items.loading && !list.length && <div className="inline-empty">No inventory items found.</div>}</Section>
  </div>
}

export function ItemDetail({ token, user, id, back, setModal }) {
  const [stockViewMode, setStockViewMode] = useState('grid');
  const cats = useRows('/inventory-categories', token);
  const itemState = useRows(`/inventory-items/${id}`, token);
  const item = itemState.data?.id ? itemState.data : null;
  const stock = useRows('/warehouse-stock', token).rows.filter(s => Number(s.item_id) === Number(id));
  const wh = useRows('/warehouses', token).rows;
  const tx = useRows('/inventory-transactions', token).rows.filter(t => Number(t.item_id) === Number(id));
  const total = stock.reduce((s, x) => s + Number(x.quantity || 0), 0);
  return <div className="page biz-page">
    <WorkspaceHeader back={back} eyebrow="INVENTORY ITEM" title={item?.name || 'Item'} action={hasPermission(user, 'items', 'write') && item && <button className="secondary" onClick={() => setModal({ type: 'item', item, categories: cats.rows, reload: itemState.reload })}><Edit3 size={15}/> Edit item</button>}>
      <p className="muted">Stock position and transaction history for this material.</p>
    </WorkspaceHeader>
    <div className="stats-grid biz-stats">
      <Stat label="Current stock" value={`${total} ${item?.unit || ''}`} />
      <Stat label="Low-stock threshold" value={nice(item?.threshold)} />
      <Stat label="Unit cost" value={money(item?.unit_cost || item?.unitCost)} />
      <Stat label="Category" value={item?.category_name || '—'} />
    </div>
    <Section title="Warehouse positions" eyebrow="STOCK BY LOCATION" action={<ViewToggle value={stockViewMode} onChange={setStockViewMode} />}>
      <div className={stockViewMode === 'grid' ? 'biz-grid compact-grid' : 'biz-list'}>{stock.map(s => <Card key={s.id} icon={Truck} title={wh.find(w => Number(w.id) === Number(s.warehouse_id))?.name || 'Warehouse'} subtitle={`${s.quantity} ${item?.unit || 'units'}`} />)}</div>
    </Section>
    <Section title="Transactions" eyebrow="HISTORY">
      <div className="biz-table">
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>Quantity</th>
              <th>Supplier</th>
              <th>Reference</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>{tx.slice(0, 30).map(t => <tr key={t.id}>
            <td>{t.transaction_type}</td>
            <td>{t.quantity}</td>
            <td>{t.supplier_name || '—'}</td>
            <td>{t.reference || '—'}</td>
            <td>{t.transaction_date?.slice(0, 10) || t.created_at?.slice(0, 10) || '—'}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </Section>
  </div>
}

export default function InventoryPage({ root = 'inventory', routeIds = [], routeStack = null, token, user, search, onNavigate }) {
  const { current, open, back, modal, setModal, toast, notify } = useModuleState(root, routeIds, routeStack, onNavigate);
  const common = { token, user, search, open, back, modal, setModal, notify, root, onNavigate };
  let content = current.type === 'warehouse' ? <WarehouseDetail {...common} id={current.id} /> : current.type === 'item' ? <ItemDetail {...common} id={current.id} /> : current.type === 'warehouses' ? <WarehousesHome {...common} /> : <InventoryHome {...common} />;
  const close = () => setModal(null);
  return <>{content}
    {modal?.type === 'warehouse' && <WarehouseForm modal={modal} close={close} token={token} notify={notify} />}
    {modal?.type === 'item' && <ItemForm modal={modal} close={close} token={token} notify={notify} />}
    {modal?.type === 'category' && <CategoryForm modal={modal} close={close} token={token} notify={notify} />}
    {modal?.type === 'stockReceive' && <StockForm modal={modal} close={close} token={token} notify={notify} mode="receive" />}
    {modal?.type === 'stockAdjustment' && <StockForm modal={modal} close={close} token={token} notify={notify} mode={modal.mode} />}
    {modal?.type === 'materialRequest' && <MaterialRequestForm modal={modal} close={close} token={token} notify={notify} />}
    {toast && <div className="biz-toast" role="alert" aria-live="assertive">{toast}</div>}
  </>;
}
