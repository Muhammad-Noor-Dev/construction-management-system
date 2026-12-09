import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Building2, CalendarDays, CheckCircle2, ChevronRight, CircleDollarSign, Edit3, HardHat, MapPin, Package, Plus, Settings, Star, Truck, Users, X, Save, ClipboardList, AlertTriangle, RefreshCw, UserRound, ShieldCheck, FileText, Search, Check, Ban, RotateCcw, Eye, Pencil, Trash2, Download, Upload, Wallet, Receipt, Clock, Wrench, Boxes, Layers, Warehouse, UserCheck, UserX, Info, Lock, KeyRound } from 'lucide-react';
import { api, unwrap, nice } from '../lib/api';
import { hasPermission } from '../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section, FormButton } from '../components/WorkspaceUI';
import { SystemSettingForm } from './SettingsForms';
import { useModuleState } from '../components/WorkspaceUI';
export function GlobalLowStockThreshold({ token, notify, onSaved }) {
  const [value, setValue] = useState('0');
  const [exists, setExists] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const result = unwrap(await api('/system-settings/key/global_low_stock_threshold', { token }));
        if (live && result) {
          setValue(String(result.setting_value ?? '0'));
          setExists(true);
        }
      } catch (e) {
        if (live && !/404|not found/i.test(e.message || '')) setLoadError(e.message || 'Unable to load setting.');
      } finally { if (live) setLoading(false); }
    })();
    return () => { live = false; };
  }, [token]);
  const save = async () => {
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < 0) {
      notify('Enter a whole number greater than or equal to zero.');
      return;
    }
    setSaving(true);
    try {
      const body = {
        setting_key: 'global_low_stock_threshold',
        setting_value: String(parsed),
        description: 'Global minimum stock level used for low-stock alerts. The higher of this value and an item’s own threshold is applied.'
      };
      await api(exists
        ? '/system-settings/key/global_low_stock_threshold'
        : '/system-settings', {
        method: exists ? 'PUT' : 'POST', token, body
      });
      setExists(true);
      await onSaved?.();
      notify('Global low-stock threshold saved. Dashboard low-stock alerts will use it immediately.');
    } catch (e) { notify(`Threshold was not saved: ${e.message}`); }
    finally { setSaving(false); }
  };
  return <section className="panel" style={{ marginBottom: 20 }}>
    <div className="panel-head"><div><span className="eyebrow">INVENTORY CONFIGURATION</span><h3>Global low-stock threshold</h3><p className="muted">A system-wide minimum alert level. Each item keeps its own threshold; the system uses whichever threshold is higher.</p></div></div>
    {loadError && <div className="error">Could not load the current threshold: {loadError}</div>}
    <div className="form-grid">
      <Field label="Global minimum quantity (0 disables the global override)">
        <input type="number" min="0" step="1" value={value} disabled={loading || saving} onChange={e => setValue(e.target.value)} />
      </Field>
      <div className="modal-actions"><FormButton primary onClick={save}>{saving ? 'Saving…' : 'Save threshold'}</FormButton></div>
    </div>
  </section>;
}

export function SettingsHome({ token, user, search, setModal, notify }) {
  const state = useRows('/system-settings', token);
  const filtered = state.rows.filter(row => row.setting_key !== 'global_low_stock_threshold' && JSON.stringify(row).toLowerCase().includes(String(search || '').toLowerCase()));
  if (!hasPermission(user, 'settings', 'read')) return <div className="page biz-page"><div className="access-denied"><h2>Access restricted</h2><p>System settings are available to administrators only.</p></div></div>;
  return <div className="page biz-page">
    <WorkspaceHeader eyebrow="ADMINISTRATION" title="System Settings" action={<div className="head-actions"><button className="primary" onClick={() => setModal({ type: 'systemSetting', onSaved: state.reload })}><Plus size={16} /> Add setting</button><button className="secondary" onClick={state.reload}>Refresh</button></div>}>
      <p className="muted">Configure system-wide behaviour. Saved configuration is read by the backend when stock alerts are requested.</p>
    </WorkspaceHeader>
    <GlobalLowStockThreshold token={token} notify={notify} onSaved={state.reload} />
    {state.error && <div className="error">Could not load system settings: {state.error}</div>}
    {state.loading ? <div className="loading">Loading system settings…</div> : filtered.length ? <div className="biz-grid">{filtered.map(row => <Card key={row.id} icon={Settings} title={row.setting_key} subtitle={row.description || 'No description'} meta={[`Value: ${row.setting_value ?? ''}`, row.updated_by_name ? `Updated by: ${row.updated_by_name}` : 'Not yet attributed']} actions={<><button className="secondary small-btn" onClick={() => setModal({ type: 'systemSetting', setting: row, onSaved: state.reload })}>Edit</button><button className="secondary small-btn" onClick={async () => { if (!window.confirm('Delete this system setting?')) return; try { await api(`/system-settings/key/${encodeURIComponent(row.setting_key)}`, { method: 'DELETE', token }); await state.reload(); notify('System setting deleted.'); } catch (e) { notify(`Setting was not deleted: ${e.message}`); } }}>Delete</button></>} />)}</div> : <div className="inline-empty">No additional system settings have been configured.</div>}
  </div>;
}
export default function SettingsPage({ root = 'settings', routeIds = [], routeStack = null, token, user, search, onNavigate }) {
 const { current, open, back, modal, setModal, toast, notify } = useModuleState(root, routeIds, routeStack, onNavigate);
 const common = { token, user, search, open, back, modal, setModal, notify, root, onNavigate };
 const content = <SettingsHome {...common} />;
 const close = () => setModal(null);
 return <>{content}
  {modal?.type === 'systemSetting' && <SystemSettingForm modal={modal} close={close} token={token} notify={notify} />}
  {toast && <div className="biz-toast" role="alert" aria-live="assertive">{toast}</div>}
 </>;
}