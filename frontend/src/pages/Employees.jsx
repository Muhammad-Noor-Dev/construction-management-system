import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Building2, CalendarDays, CheckCircle2, ChevronRight, CircleDollarSign, Edit3, HardHat, MapPin, Package, Plus, Settings, Star, Truck, Users, X, Save, ClipboardList, AlertTriangle, RefreshCw, UserRound, ShieldCheck, FileText, Search, Check, Ban, RotateCcw, Eye, Pencil, Trash2, Download, Upload, Wallet, Receipt, Clock, Wrench, Boxes, Layers, Warehouse, UserCheck, UserX, Info, Lock, KeyRound } from 'lucide-react';
import { api, unwrap, nice } from '../lib/api';
import { hasPermission } from '../config/modules';
import { cents, money, pct, normalizeCnicInput, isValidPakistaniCnic, isValidPakistaniPhone, today, Field, Modal, Stat, Progress, Card, ViewToggle, WorkspaceHeader, useRows, Section, FormButton } from '../components/WorkspaceUI';
import { useModuleState } from '../components/WorkspaceUI';
import { EmployeeForm, EmployeeAssignmentForm } from './WorkforceForms';

export function EmployeesHome({ token, user, search, open, setModal, notify }) {
  const [viewMode, setViewMode] = useState('grid');
  const { rows, loading, error, reload } = useRows('/employees', token);
  const matches = rows.filter(x => JSON.stringify(x).toLowerCase().includes(search.toLowerCase()));
  const activeEmployees = matches.filter(e => (e.is_active ?? e.isActive) !== false);
  const inactiveEmployees = matches.filter(e => (e.is_active ?? e.isActive) === false);
  const canWrite = hasPermission(user, 'employees', 'write');
  const renderEmployee = (e, inactive) => <Card key={e.id} icon={Users} title={e.full_name || e.fullName} subtitle={e.job_title || e.jobTitle || 'Employee'} meta={[e.phone || 'No phone', inactive ? 'Inactive' : 'Active']} onClick={() => open('employee', e.id)} actions={canWrite ? inactive ? <button className="primary small-btn" onClick={async () => { if (!window.confirm(`Reactivate ${e.full_name || e.fullName}?`)) return; try { await api(`/employees/${e.id}/activate`, { method: 'PATCH', token, body: {} }); await reload(); notify('Employee reactivated successfully.'); } catch (err) { setModal({ type: 'notice', message: `Employee could not be activated: ${err.message}` }); } }}>Activate</button> : <button className="secondary small-btn" onClick={async () => { if (!window.confirm(`Deactivate ${e.full_name || e.fullName}? They will remain in HR history but cannot be assigned to new work.`)) return; try { await api(`/employees/${e.id}/deactivate`, { method: 'PATCH', token, body: {} }); await reload(); notify('Employee moved to inactive employees.'); } catch (err) { setModal({ type: 'notice', message: `Employee could not be deactivated: ${err.message}` }); } }}>Deactivate</button> : null} />;
  return <div className="page biz-page">
    <WorkspaceHeader eyebrow="WORKFORCE" title="Employees" action={<div className="head-actions"><ViewToggle value={viewMode} onChange={setViewMode} />{canWrite && <button className="primary" onClick={() => setModal({ type: 'employee', reload, token, notify, user })}><Plus size={16} /> New employee</button>}</div>}>
      <p className="muted">Open an employee to see site assignment and employment information without entering IDs.</p>
    </WorkspaceHeader>
    {error && <div className="error">{error}</div>}
    {loading ? <div className="loading">Loading employees…</div> : <>
      <Section title="Active employees" eyebrow={`${activeEmployees.length} ACTIVE`}>
        {activeEmployees.length ? <div className={viewMode === 'grid' ? 'biz-grid' : 'biz-list'}>{activeEmployees.map(e => renderEmployee(e, false))}</div> : <div className="inline-empty">No active employees found.</div>}
      </Section>
      <Section title="Inactive employees" eyebrow={`${inactiveEmployees.length} DISABLED`}>
        {inactiveEmployees.length ? <div className={viewMode === 'grid' ? 'biz-grid' : 'biz-list'}>{inactiveEmployees.map(e => renderEmployee(e, true))}</div> : <div className="inline-empty">No inactive employees.</div>}
      </Section>
    </>}
  </div>;
}

export function EmployeeDetail({ token, user, id, back, setModal }) {
  const [assignmentViewMode, setAssignmentViewMode] = useState('grid');
  const employeeState = useRows(`/employees/${id}`, token);
  const emp = employeeState.data?.id ? employeeState.data : null;
  const assigns = useRows('/employee-site-assignments', token).rows.filter(a => Number(a.employee_id) === Number(id));
  const sites = useRows('/sites', token).rows;
  return <div className="page biz-page">
    <WorkspaceHeader back={back} eyebrow="EMPLOYEE PROFILE" title={emp?.full_name || emp?.fullName || 'Employee'} action={hasPermission(user, 'employees', 'write') && emp && <button className="secondary" onClick={() => setModal({ type: 'employee', employee: emp, reload: employeeState.reload, user })}><Edit3 size={15}/> Edit employee</button>}>
      <p className="muted">Assignment and job information stay connected to the employee.</p>
    </WorkspaceHeader>
    <div className="stats-grid biz-stats">
      <Stat label="Payment type" value={emp?.payment_type || emp?.paymentType || '—'} />
      <Stat label="Monthly gross" value={money(emp?.monthly_gross || emp?.monthlyGross)} />
      <Stat label="Daily rate" value={money(emp?.daily_rate || emp?.dailyRate)} />
      <Stat label="Phone" value={emp?.phone || '—'} />
    </div>
    <Section title="Site assignments" eyebrow="WHERE THEY WORK" action={<ViewToggle value={assignmentViewMode} onChange={setAssignmentViewMode} />}>{assigns.length ? <div className={assignmentViewMode === 'grid' ? 'biz-grid compact-grid' : 'biz-list'}>{assigns.map(a => {
      const s = sites.find(x => Number(x.id) === Number(a.site_id));
      return <Card key={a.id} icon={MapPin} title={s?.name || 'Site'} subtitle={s?.location || ''} meta={[`From ${a.start_date}`]} />
    })}</div> : <div className="inline-empty">No site assignments.</div>}</Section>
  </div>
}

export function WorkforceHome({ token, user, open, setModal, notify }) { return <EmployeesHome token={token} user={user} search="" open={open} setModal={setModal} notify={notify} /> }

export default function WorkforcePage({ root = 'workforce', routeIds = [], routeStack = null, token, user, search, onNavigate }) {
  const { current, open, back, modal, setModal, toast, notify } = useModuleState(root, routeIds, routeStack, onNavigate);
  const common = { token, user, search, open, back, modal, setModal, notify, root, onNavigate };
  let content = current.type === 'employee' ? <EmployeeDetail {...common} id={current.id} /> : <WorkforceHome {...common} />;
  const close = () => setModal(null);
  return <>{content}
    {modal?.type === 'notice' && <Modal title="Action failed" onClose={close} actions={<FormButton primary onClick={close}>Close</FormButton>}><div className="error">{modal.message}</div></Modal>}
  {modal?.type === 'employee' && <EmployeeForm modal={modal} close={close} token={token} notify={notify} user={user} />}
    {modal?.type === 'employeeAssignment' && <EmployeeAssignmentForm modal={modal} close={close} token={token} notify={notify} />}
    {toast && <div className="biz-toast" role="alert" aria-live="assertive">{toast}</div>}
  </>;
}
