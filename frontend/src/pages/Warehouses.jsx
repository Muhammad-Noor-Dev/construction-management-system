import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Building2, CalendarDays, CheckCircle2, ChevronRight, CircleDollarSign, Edit3, HardHat, MapPin, Package, Plus, Settings, Star, Truck, Users, X, Save, ClipboardList, AlertTriangle, RefreshCw, UserRound, ShieldCheck, FileText, Search, Check, Ban, RotateCcw, Eye, Pencil, Trash2, Download, Upload, Wallet, Receipt, Clock, Wrench, Boxes, Layers, Warehouse, UserCheck, UserX, Info, Lock, KeyRound } from 'lucide-react';
import { api, unwrap, nice } from '../lib/api';
import { hasPermission } from '../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section } from '../components/WorkspaceUI';
import { WarehouseForm, StockForm } from './WarehousesForms';
import { MaterialRequestForm } from './RequestsForms';
import { MaterialRequestForm } from './RequestsForms';
import { useModuleState } from '../components/WorkspaceUI';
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
export default function WarehousesPage({ root = 'warehouses', routeIds = [], routeStack = null, token, user, search, onNavigate }) {
 const { current, open, back, modal, setModal, toast, notify } = useModuleState(root, routeIds, routeStack, onNavigate);
 const common = { token, user, search, open, back, modal, setModal, notify, root, onNavigate };
 const content = current.type === 'warehouse' ? <WarehouseDetail {...common} id={current.id} /> : <WarehousesHome {...common} />;
 const close = () => setModal(null);
 return <>{content}
  {modal?.type === 'warehouse' && <WarehouseForm modal={modal} close={close} token={token} notify={notify} />}
  {modal?.type === 'stockReceive' && <StockForm modal={modal} close={close} token={token} notify={notify} mode="receive" />}
  {modal?.type === 'stockAdjustment' && <StockForm modal={modal} close={close} token={token} notify={notify} mode={modal.mode} />}
  {modal?.type === 'materialRequest' && <MaterialRequestForm modal={modal} close={close} token={token} notify={notify} />}
  {toast && <div className="biz-toast" role="alert" aria-live="assertive">{toast}</div>}
 </>;
}