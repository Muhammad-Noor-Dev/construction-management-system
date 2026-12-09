import { Children, cloneElement, isValidElement, useEffect, useState } from 'react';
import { api, unwrap } from '../lib/api';
import { ArrowLeft, ArrowRight, ArrowUpRight, Building2, CalendarDays, CheckCircle2, ChevronRight, CircleDollarSign, Edit3, HardHat, MapPin, Package, Plus, Settings, Star, Truck, Users, X, Save, ClipboardList, AlertTriangle, RefreshCw, UserRound, ShieldCheck, FileText, Search, Check, Ban, RotateCcw, Eye, Pencil, Trash2, Download, Upload, Wallet, Receipt, Clock, Wrench, Boxes, Layers, Warehouse, UserCheck, UserX, Info, Lock, KeyRound } from 'lucide-react';

export const cents = v => Math.round((Number(v || 0) + Number.EPSILON) * 100) / 100;

export const money = (v) => `Rs. ${cents(v).toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const pct = (v) => Math.max(0, Math.min(100, Number(v || 0)));

export const normalizeCnicInput = value => { const digits = value.replace(/\D/g, '').slice(0, 13); return digits.length > 12 ? `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}` : digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits; };

export const isValidPakistaniCnic = value => /^\d{5}-\d{7}-\d$/.test(normalizeCnicInput(value)) && normalizeCnicInput(value).replace(/\D/g, '').length === 13;

export const isValidPakistaniPhone = value => { if (!String(value || '').trim()) return true; if (!/^[+0-9()\s-]+$/.test(value)) return false; const digits = value.replace(/\D/g, ''); return /^03\d{9}$/.test(digits) || /^923\d{9}$/.test(digits); };

export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };

export function Field({ label, children }) {
  const lower = String(label).toLowerCase();
  const optional = /\boptional\b|notes|address|phone|specialization|comment|reference|project context|location|site$/i.test(lower) || (lower.includes('email') && !lower.includes('login'));
  const enhanced = Children.map(children, child => {
    if (!isValidElement(child) || !['input', 'select', 'textarea'].includes(child.type)) return child;
    const isPhone = /phone|mobile|contact number/i.test(String(label));
    const isDate = child.type === 'input' && child.props.type === 'date';
    const originalChange = child.props.onChange;
    const enhancedProps = { required: child.props.required ?? !optional, 'aria-label': child.props['aria-label'] || String(label) };
    if (isPhone && child.type === 'input') {
      enhancedProps.type = 'tel'; enhancedProps.inputMode = 'tel'; enhancedProps.placeholder = child.props.placeholder || '+92 3XX XXXXXXX or 03XX XXXXXXX';
      enhancedProps.onChange = e => { let v = e.target.value.replace(/[^0-9+\s()-]/g, '').replace(/(?!^)\+/g, ''); originalChange?.({ ...e, target: { ...e.target, value: v } }); };
      enhancedProps.onBlur = e => { const raw=e.target.value; const digits=raw.replace(/\D/g,''); let formatted=raw; if(digits.startsWith('92') && digits.length>=12) formatted=`+92 ${digits.slice(2,5)} ${digits.slice(5)}`; else if(digits.startsWith('0') && digits.length===11) formatted=`${digits.slice(0,4)} ${digits.slice(4)}`; else if(digits.startsWith('3') && digits.length===10) formatted=`+92 ${digits.slice(0,3)} ${digits.slice(3)}`; if(formatted!==raw) originalChange?.({ ...e, target: { ...e.target, value: formatted } }); child.props.onBlur?.(e); };
    } else if (isDate && originalChange) {
      enhancedProps.onChange = e => { const value = e.target.value; const todayValue = today(); if (value && value < todayValue && !window.confirm(`You selected ${value}, which is before today. Do you want to keep this past date?`)) return; originalChange(e); };
    }
    return cloneElement(child, enhancedProps);
  });
  return <label className="biz-field"><span>{label}{enhanced?.some?.(child => isValidElement(child) && child.props.required) ? <em className="required-mark" aria-label="required"> *</em> : null}</span>{enhanced}</label>;
}

export function Modal({ title, onClose, children, actions }) {
  return <div className="modal-backdrop">
    <div className="modal biz-modal" role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-head">
        <h3>{title}</h3>
        <button className="icon-btn" onClick={onClose}>
          <X size={18} />
        </button>
      </div>
      <div className="form-grid">{children}</div>{actions && <div className="modal-actions">{actions}</div>}</div>
  </div>;
}

export function Stat({ label, value, sub, tone = '' }) {
  return <div className={`biz-stat ${tone}`}>
    <span>{label}</span>
    <strong>{value}</strong>{sub && <small>{sub}</small>}</div>;
}

export function Progress({ value }) {
  return <div className="biz-progress">
    <div>
      <i style={{ width: `${pct(value)}%` }} />
    </div>
    <b>{pct(value)}%</b>
  </div>;
}

export function Card({ title, subtitle, meta, onClick, icon: Icon = Building2, actions }) {
  return <article className="biz-card" onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} onKeyDown={e => { if (onClick && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onClick(); } }}>
    <div className="biz-card-icon">
      <Icon size={20} />
    </div>
    <div className="biz-card-body">
      <div className="biz-card-title">
        <h4>{title}</h4>
        <ChevronRight size={17} />
      </div>{subtitle && <p>{subtitle}</p>}{meta && <div className="biz-meta">{meta.map((m, i) => <span key={i}>{m}</span>)}</div>}</div>
    {actions && <div className="biz-card-actions" onClick={e => e.stopPropagation()}>{actions}</div>}
  </article>;
}

export function ViewToggle({ value, onChange }) {
  return <div className="view-toggle" role="group" aria-label="Choose display mode">
    <button type="button" className={value === 'grid' ? 'active' : ''} onClick={() => onChange('grid')} aria-pressed={value === 'grid'}>Cards</button>
    <button type="button" className={value === 'list' ? 'active' : ''} onClick={() => onChange('list')} aria-pressed={value === 'list'}>List</button>
  </div>;
}

export function WorkspaceHeader({ title, eyebrow, back, action, children }) {
  return <div className="biz-head">
    <div>{back && <button className="back-btn" onClick={back}>
      <ArrowLeft size={15} /> Back</button>}<span className="eyebrow">{eyebrow || 'WORKSPACE'}</span>
      <h2>{title}</h2>{children}</div>{action}</div>;
}

export function useRows(endpoint, token) {
  const [rows, setRows] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  async function load() {
    setLoading(true);
    try {
      const raw = unwrap(await api(endpoint, { token }));
      setData(raw);
      setRows(Array.isArray(raw) ? raw : []);
      setError('');
    } catch (e) {
      setData(null);
      setRows([]);
      setError(e.message);
    } finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [endpoint, token]);
  return { rows, data, loading, error, reload: load };
}

export function Section({ title, eyebrow, action, children }) {
  return <section className="biz-section">
    <div className="section-head">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h3>{title}</h3>
      </div>{action}</div>{children}</section>;
}

export function FormButton({ onClick, children, primary = false }) {
  return <button type="button" className={primary ? 'primary' : 'secondary'} onClick={event => {
    if (primary) {
      const modal = event.currentTarget.closest('.biz-modal');
      const invalid = [...(modal?.querySelectorAll('input,select,textarea') || [])].find(field => field.required && !field.disabled && !field.checkValidity());
      if (invalid) { invalid.reportValidity(); invalid.focus(); return; }
    }
    onClick?.();
  }}>{children}</button>;
}

export function useModuleState(root, routeIds = [], routeStack = null, onNavigate) {
  const [stack, setStack] = useState(() => Array.isArray(routeStack) && routeStack.length ? routeStack : []);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState('');
  const current = stack[stack.length - 1] || { type: root };
  useEffect(() => {
    if (Array.isArray(routeStack) && routeStack.length) { setStack(routeStack); return; }
    if (!routeIds?.length) { setStack([]); return; }
    const id = Number(routeIds[0]);
    if (!Number.isInteger(id) || id <= 0) return;
    const detailByRoot = { projects: 'project', clients: 'client', contractors: 'contractor', warehouses: 'warehouse', inventory: 'item' };
    const detail = detailByRoot[root];
    if (detail) setStack([{ type: detail, id }]);
  }, [root, routeIds?.[0], routeStack]);
  function open(type, id, data = null) {
    const next = [...stack, { type, id, data }];
    setStack(next);
    onNavigate?.(root, next);
  }
  function back() {
    const next = stack.slice(0, -1);
    setStack(next);
    onNavigate?.(root, next);
  }
  function notify(message) {
    setToast(String(message || 'Something went wrong. Please try again.'));
    setTimeout(() => setToast(''), 6500);
  }
  return { current, open, back, modal, setModal, toast, notify };
}
