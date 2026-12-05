import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, FileText, RefreshCw, Trash2, WalletCards } from 'lucide-react';
import { api, unwrap } from '../lib/api';
import { hasPermission } from '../config/modules';
const rowsOf = r => { const d=unwrap(r); return Array.isArray(d)?d:(d?.rows||d?.items||d?.records||[]); };
const cash = v => `Rs. ${Number(v || 0).toLocaleString('en-PK',{maximumFractionDigits:2})}`;
export default function PayrollWorkspace({ token, user, notify }) {
  const [periods,setPeriods]=useState([]),[records,setRecords]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[busy,setBusy]=useState(false),[year,setYear]=useState(new Date().getFullYear()),[month,setMonth]=useState(new Date().getMonth()+1),[selected,setSelected]=useState('');
  const canGenerate = hasPermission(user,'payroll-periods','write') && ['Admin','Accounts'].includes(user?.role);
  const canApprove = user?.role === 'Admin';
  const canPay = ['Admin','Accounts'].includes(user?.role);
  const canCancelDraft = ['Admin','Accounts'].includes(user?.role);
  async function load() {
    setLoading(true); setError('');
    try { const p=rowsOf(await api('/payroll-periods',{token})); setPeriods(p); const wanted=selected || p[0]?.id || ''; setSelected(String(wanted)); if(wanted){ const all=rowsOf(await api('/payroll-records',{token})); setRecords(all.filter(x=>Number(x.payroll_period_id ?? x.payrollPeriodId)===Number(wanted))); } else setRecords([]); }
    catch(e){ setError(e.message); } finally { setLoading(false); }
  }
  useEffect(()=>{load();},[token]);
  useEffect(()=>{ if(selected){ (async()=>{try{const all=rowsOf(await api('/payroll-records',{token}));setRecords(all.filter(x=>Number(x.payroll_period_id ?? x.payrollPeriodId)===Number(selected)));}catch(e){setError(e.message)}})(); }else setRecords([]); },[selected,token]);
  const period=periods.find(p=>String(p.id)===String(selected));
  const totals=useMemo(()=>records.reduce((a,r)=>({gross:a.gross+Number(r.gross_salary||0),deductions:a.deductions+Number(r.total_deductions||0),net:a.net+Number(r.net_pay||0)}),{gross:0,deductions:0,net:0}),[records]);
  async function generate(){setBusy(true);setError('');try{const r=unwrap(await api('/completion/payroll/generate',{method:'POST',token,body:{year:Number(year),month:Number(month)}}));if(r.locked){setError(r.message || `Payroll was not prepared: ${(r.missing_attendance||[]).join(', ') || 'the selected period is not ready'}.`);await load();if(r.period_id)setSelected(String(r.period_id));}else{notify?.('Payroll calculated from recorded attendance. Review the prepared payroll before approval.');await load();if(r.period_id)setSelected(String(r.period_id));}}catch(e){setError(e.message)}finally{setBusy(false)}}
  async function transition(action){
    if(!period?.id)return;
    let rejectionReason='';
    if(action==='reject'){
      rejectionReason=window.prompt('Enter the reason for rejecting this payroll:') || '';
      if(!rejectionReason.trim())return;
    }else{
      const message=action==='approve'?'Approve this payroll period?':'Mark this approved payroll as Paid and generate payslips?';
      if(!window.confirm(message))return;
    }
    setBusy(true);setError('');
    try{
      if(action==='approve')await api(`/completion/payroll/${period.id}/approve`,{method:'POST',token});
      else if(action==='reject')await api(`/completion/payroll/${period.id}/reject`,{method:'POST',token,body:{rejectionReason:rejectionReason.trim()}});
      else await api(`/completion/payroll/${period.id}/pay`,{method:'POST',token});
      notify?.(action==='approve'?'Payroll approved.':action==='reject'?'Payroll rejected and returned to Draft.':'Payroll marked paid and payslips generated.');
      await load();
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }
  async function cancelDraft(){if(!period?.id||period.status!=='Draft')return;if(!window.confirm('Cancel this Draft payroll period? Only an empty Draft can be cancelled. Employee payroll records and approved/paid periods are protected.'))return;setBusy(true);setError('');try{await api(`/payroll-periods/${period.id}`,{method:'DELETE',token});notify?.('Draft payroll period cancelled.');setPeriods(current=>current.filter(p=>Number(p.id)!==Number(period.id)));setSelected('');setRecords([]);}catch(e){setError(e.message)}finally{setBusy(false)}}
  return <div className="page biz-page payroll-workspace"><div className="biz-head"><div><span className="eyebrow">PEOPLE & FINANCE</span><h2>Payroll</h2><p className="muted">Prepare payroll from attendance, review employee totals, approve it with an authorized account, then mark it paid to generate payslips.</p></div><button className="secondary" onClick={load}><RefreshCw size={15}/> Refresh</button></div>
    {error&&<div className="error" role="alert">{error}</div>}
    {canGenerate&&<section className="panel payroll-generate"><div><span className="eyebrow">STEP 1 · PREPARE</span><h3>Generate monthly payroll</h3><p className="muted">Missing Monday-Friday attendance is treated as absence. Monthly Salaried employees receive a deduction for each absent or unrecorded working day; Daily Rate employees are paid only for Present days. Saturdays and Sundays are excluded.</p></div><div className="payroll-generate-controls"><label>Year<input type="number" min="2020" max="2100" value={year} onChange={e=>setYear(e.target.value)}/></label><label>Month<select value={month} onChange={e=>setMonth(Number(e.target.value))}>{Array.from({length:12},(_,i)=><option key={i+1} value={i+1}>{new Date(2000,i,1).toLocaleString('en',{month:'long'})}</option>)}</select></label><button className="primary" disabled={busy||!year||Number(year)<2020||Number(year)>2100} onClick={generate}>{busy?'Processing…':'Generate payroll'} <CalendarDays size={16}/></button></div></section>}
    <section className="panel"><div className="panel-head"><div><span className="eyebrow">STEP 2 · REVIEW</span><h3>Payroll periods</h3></div><span className="count-pill">{periods.length} periods</span></div>{loading?<div className="loading">Loading payroll…</div>:periods.length?<div className="payroll-period-grid">{periods.map(p=><button key={p.id} className={`payroll-period-card ${String(selected)===String(p.id)?'selected':''}`} onClick={()=>setSelected(String(p.id))}><span>{new Date(Number(p.year)||2000,Number(p.month||1)-1,1).toLocaleString('en',{month:'long',year:'numeric'})}</span><b>{p.status||'Draft'}</b><small>Payroll period #{p.id}</small></button>)}</div>:<div className="dashboard-empty">No payroll periods yet. Generate a period to begin.</div>}</section>
    {period && user?.role === 'Accounts' && period.status === 'Prepared' && <div className="account-callout payroll-approval-guidance"><b>Payroll is ready for Admin approval</b><span>Review the attendance, deductions, and net pay below. The SRS assigns final payroll approval to Admin; Accounts prepares and reviews the payroll.</span></div>}
    {period?.status === 'Draft' && (user?.role === 'Admin' || user?.role === 'Accounts') && <div className="account-callout payroll-approval-guidance"><b>{period.rejection_reason ? 'Payroll returned to Draft' : 'Payroll is in Draft'}</b><span>{period.rejection_reason ? `Latest note: ${period.rejection_reason}. Review the payroll and regenerate it when ready.` : 'Accounts can prepare this payroll for Admin review.'}</span></div>}
    {period&&<><section className="payroll-summary-grid"><div className="biz-stat"><span>Employees in payroll</span><strong>{records.length}</strong><small>Selected period</small></div><div className="biz-stat"><span>Gross pay</span><strong>{cash(totals.gross)}</strong><small>Before deductions</small></div><div className="biz-stat"><span>Deductions</span><strong>{cash(totals.deductions)}</strong><small>Recorded deductions</small></div><div className="biz-stat"><span>Net payroll</span><strong>{cash(totals.net)}</strong><small>Payable amount</small></div></section>
      <section className="panel"><div className="panel-head"><div><span className="eyebrow">STEP 3 · AUTHORIZE</span><h3>{period.year}-{String(period.month).padStart(2,'0')} payroll review</h3><p className="muted">Current status: <b>{period.status}</b>. Prepared payroll can be approved by Admin; only approved payroll can be marked Paid.</p></div><div className="action-row">{canApprove&&['Prepared','Under Review'].includes(period.status)&&<><button className="secondary" disabled={busy||!records.length} onClick={()=>transition('reject')}>Reject payroll</button><button className="primary" disabled={busy||!records.length} onClick={()=>transition('approve')}><CheckCircle2 size={16}/> Approve payroll</button></>}{canPay&&period.status==='Approved'&&<button className="primary" disabled={busy||!records.length} onClick={()=>transition('pay')}><WalletCards size={16}/> Mark paid & create payslips</button>}{canCancelDraft&&period.status==='Draft'&&!records.length&&<button className="secondary" disabled={busy} onClick={cancelDraft}><Trash2 size={16}/> Cancel Draft</button>}</div></div>{records.length?<div className="biz-table"><table><thead><tr><th>Employee</th><th>Working days</th><th>Present</th><th>Absent</th><th>Gross</th><th>Deductions</th><th>Net pay</th></tr></thead><tbody>{records.map(r=><tr key={r.id}><td>{r.full_name||r.employee_name||`Employee #${r.employee_id}`}</td><td>{r.working_days??'—'}</td><td>{r.present_days??'—'}</td><td>{r.absent_days??'—'}</td><td>{cash(r.gross_salary)}</td><td>{cash(r.total_deductions)}</td><td><b>{cash(r.net_pay)}</b></td></tr>)}</tbody></table></div>:<div className="dashboard-empty">No payroll records are attached to this period yet.</div>}</section></>}
    <section className="panel payroll-process-note"><FileText size={20}/><div><b>Payroll control sequence</b><p>Attendance recorded → payroll generated → Accounts reviews calculations → Admin approves → Accounts or Admin marks it Paid → payslips are created. The backend rejects out-of-order transitions.</p></div></section>
  </div>;
}
