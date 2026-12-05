import { useEffect, useMemo, useState } from 'react';
import { FileText, Printer, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { api } from '../lib/api';
import { hasPermission, roleLabel } from '../config/modules';

const money = value => `Rs. ${Number(value || 0).toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const monthName = (year, month) => new Date(Number(year), Number(month) - 1, 1).toLocaleString('en-PK', { month: 'long', year: 'numeric' });

export default function Payslips({ token, user, search = '' }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  const canRead = hasPermission(user, 'payslips', 'read');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const response = await api('/payslips', { token });
      const data = response?.data ?? response;
      setRows(Array.isArray(data) ? data : (data?.rows || data?.items || data?.records || []));
    } catch (err) {
      setError(err.message || 'Unable to load payslips.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [token]);

  const filtered = useMemo(() => rows.filter(row =>
    JSON.stringify(row).toLowerCase().includes(String(search || '').toLowerCase())
  ), [rows, search]);

  if (!canRead) return <div className="page"><div className="access-denied">
    <ShieldCheck size={42} /><h2>Access restricted</h2>
    <p>Your <b>{roleLabel(user)}</b> role does not have permission to view payslips.</p>
  </div></div>;

  return <div className="page biz-page payslips-workspace">
    <div className="biz-head">
      <div><span className="eyebrow">PEOPLE & FINANCE</span><h2>Employee Payslips</h2>
        <p className="muted">View and print payslips generated from approved and paid payroll periods.</p>
      </div>
      <button className="secondary" onClick={load} disabled={loading}><RefreshCw size={15}/> Refresh</button>
    </div>
    {error && <div className="error" role="alert">{error}</div>}
    {loading ? <div className="loading">Loading payslips…</div> : filtered.length ? <>
      <div className="panel">
        <div className="panel-head"><div><h3>Generated payslips</h3><p className="muted">{filtered.length} payslip{filtered.length === 1 ? '' : 's'} available</p></div></div>
        <div className="biz-table"><table>
          <thead><tr><th>Employee</th><th>Payroll month</th><th>Working days</th><th>Present</th><th>Absent</th><th>Net pay</th><th>Action</th></tr></thead>
          <tbody>{filtered.map(row => <tr key={row.id}>
            <td><b>{row.employee_name || `Employee #${row.employee_id}`}</b></td>
            <td>{monthName(row.year, row.month)}</td>
            <td>{row.working_days ?? '—'}</td><td>{row.present_days ?? '—'}</td><td>{row.absent_days ?? '—'}</td>
            <td><b>{money(row.net_pay)}</b></td>
            <td><button className="secondary small-btn" onClick={() => setSelected(row)}> <FileText size={14}/> View payslip</button></td>
          </tr>)}</tbody>
        </table></div>
      </div>
      {selected && <div className="payslip-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setSelected(null); }}>
        <section className="payslip-modal" role="dialog" aria-modal="true" aria-labelledby="payslip-modal-title">
          <div className="payslip-modal-toolbar">
            <div><span className="eyebrow">PAYSLIP #{selected.id}</span><h3 id="payslip-modal-title">Employee payslip</h3><p className="muted">{monthName(selected.year, selected.month)}</p></div>
            <div className="action-row"><button className="primary" onClick={() => window.print()}><Printer size={15}/> Print</button>
              <button className="secondary" onClick={() => setSelected(null)}><X size={15}/> Close</button></div>
          </div>
          <article className="payslip-print-area">
            <div className="payslip-document-head"><div><span className="eyebrow">HR BUILDERS</span><h2>Employee Payslip</h2><p>{monthName(selected.year, selected.month)}</p></div><strong>PAID</strong></div>
            <div className="payslip-employee"><div><span>Employee</span><b>{selected.employee_name || `Employee #${selected.employee_id}`}</b></div>
              <div><span>Employee ID</span><b>{selected.employee_id ?? '—'}</b></div>
              <div><span>Payroll period</span><b>{monthName(selected.year, selected.month)}</b></div>
              <div><span>Generated on</span><b>{selected.generated_at ? new Date(selected.generated_at).toLocaleDateString('en-PK') : '—'}</b></div>
            </div>
            <h3>Attendance summary</h3>
            <div className="payslip-attendance"><div><span>Working days</span><b>{selected.working_days ?? '—'}</b></div><div><span>Present days</span><b>{selected.present_days ?? '—'}</b></div><div><span>Absent days</span><b>{selected.absent_days ?? '—'}</b></div></div>
            <h3>Salary breakdown</h3>
            <div className="payslip-pay-row"><span>Gross salary</span><b>{money(selected.gross_salary)}</b></div>
            <div className="payslip-pay-row"><span>Total deductions</span><b>{money(selected.total_deductions)}</b></div>
            <div className="payslip-net-row"><span>Net pay</span><strong>{money(selected.net_pay)}</strong></div>
            <p className="payslip-footnote">This payslip was generated by the HR Builders Construction Management System.</p>
          </article>
        </section>
      </div>}
    </> : <div className="panel dashboard-empty"><FileText size={24}/><h3>No payslips found</h3><p>Payslips will appear here after a payroll period is marked Paid.</p></div>}
    <style>{`
      .payslip-modal-backdrop{position:fixed;inset:0;z-index:1000;background:rgba(15,23,42,.62);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:24px}
      .payslip-modal{width:min(760px,100%);max-height:calc(100vh - 48px);overflow:auto;background:#fff;border-radius:16px;box-shadow:0 24px 80px rgba(0,0,0,.28)}
      .payslip-modal-toolbar{position:sticky;top:0;z-index:2;background:#fff;border-bottom:1px solid #e6e9ee;padding:18px 24px;display:flex;justify-content:space-between;align-items:center;gap:16px}
      .payslip-modal-toolbar h3{font-family:'Space Grotesk';font-size:20px;margin:5px 0 2px}.payslip-modal-toolbar p{margin:0}
      .payslip-print-area{padding:28px 32px 32px;color:#17202b}
      .payslip-document-head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #25364a;padding-bottom:18px;margin-bottom:20px}
      .payslip-document-head h2{margin:6px 0}.payslip-document-head p{margin:0;color:#64748b}
      .payslip-document-head>strong{border:1px solid #15803d;color:#15803d;padding:6px 12px;border-radius:6px}
      .payslip-employee,.payslip-attendance{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:16px 0 24px}
      .payslip-employee>div,.payslip-attendance>div{display:flex;flex-direction:column;gap:5px;padding:12px;background:#f8fafc;border-radius:8px}
      .payslip-employee span,.payslip-attendance span{font-size:12px;color:#64748b}.payslip-print-area h3{margin:20px 0 10px}
      .payslip-pay-row,.payslip-net-row{display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #e2e8f0}
      .payslip-net-row{font-size:18px;border-bottom:0;border-top:2px solid #25364a;margin-top:8px;padding-top:16px}
      .payslip-footnote{margin-top:28px;color:#64748b;font-size:12px}
      @media print{body *{visibility:hidden!important}.payslip-print-area,.payslip-print-area *{visibility:visible!important}.payslip-print-area{position:absolute!important;left:0!important;top:0!important;width:100%!important;padding:24px!important;background:white!important;color:#111827!important;box-shadow:none!important}.payslip-modal-backdrop{position:absolute!important;inset:0!important;padding:0!important;background:white!important;backdrop-filter:none!important}.payslip-modal{width:100%!important;max-height:none!important;overflow:visible!important;border:0!important;border-radius:0!important;box-shadow:none!important}.payslip-modal-toolbar{display:none!important}}
      @media(max-width:650px){.payslip-employee,.payslip-attendance{grid-template-columns:1fr}.payslip-modal-backdrop{padding:10px}.payslip-modal{max-height:calc(100vh - 20px)}.payslip-modal-toolbar{align-items:flex-start;padding:15px;flex-direction:column}.payslip-print-area{padding:20px}}
    `}</style>
  </div>;
}
