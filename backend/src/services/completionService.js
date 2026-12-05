const pool = require("../config/database");

const n = (v) => Number(v || 0);
const cents = (v) => Math.round((Number(v || 0) + Number.EPSILON) * 100) / 100;

async function clientStatement(clientId) {
  const r = await pool.query(`
    SELECT c.id,c.name,c.email,c.phone,
      COALESCE((SELECT SUM(amount) FROM client_invoices i WHERE i.client_id=c.id AND i.status <> 'Cancelled'),0) total_invoiced,
      COALESCE((SELECT SUM(amount) FROM client_payments p WHERE p.client_id=c.id),0) total_received
    FROM clients c WHERE c.id=$1`, [clientId]);
  if (!r.rows[0]) throw new Error("Client not found");
  const x=r.rows[0]; x.outstanding=cents(n(x.total_invoiced)-n(x.total_received));
  x.invoices=(await pool.query(`SELECT i.*, COALESCE((SELECT SUM(p.amount) FROM client_payments p WHERE p.client_id=i.client_id AND p.invoice_reference=i.invoice_number),0) paid FROM client_invoices i WHERE i.client_id=$1 ORDER BY i.id DESC`,[clientId])).rows;
  return x;
}

async function contractorStatement(contractorId) {
  const r=await pool.query(`
    SELECT c.id,c.name,c.specialization,c.phone,c.email,
      COALESCE((SELECT SUM(payable_amount) FROM project_contractors pc WHERE pc.contractor_id=c.id),0) total_payable,
      COALESCE((SELECT SUM(amount) FROM contractor_payments p WHERE p.contractor_id=c.id),0) total_paid
    FROM contractors c WHERE c.id=$1`,[contractorId]);
  if(!r.rows[0]) throw new Error("Contractor not found");
  const x=r.rows[0]; x.outstanding=cents(n(x.total_payable)-n(x.total_paid));
  x.assignments=(await pool.query(`SELECT pc.*,p.name project_name,s.name site_name FROM project_contractors pc JOIN projects p ON p.id=pc.project_id JOIN sites s ON s.id=pc.site_id WHERE pc.contractor_id=$1 ORDER BY pc.id DESC`,[contractorId])).rows;
  return x;
}

async function createInvoice(data,userId){
  const r=await pool.query(`INSERT INTO client_invoices(client_id,project_id,invoice_number,description,amount,issue_date,due_date,created_by) VALUES($1,$2,$3,$4,$5,COALESCE($6,CURRENT_DATE),$7,$8) RETURNING *`,[data.clientId,data.projectId||null,data.invoiceNumber,data.description||null,data.amount,data.issueDate||null,data.dueDate||null,userId]);
  return r.rows[0];
}

async function recordClientPayment(data,userId){
  const client=await pool.connect();
  try{
    await client.query('BEGIN');
    const inv=await client.query(`SELECT i.*, COALESCE((SELECT SUM(amount) FROM client_payments WHERE client_id=i.client_id AND invoice_reference=i.invoice_number),0) paid FROM client_invoices i WHERE i.invoice_number=$1 FOR UPDATE`,[data.invoiceReference]);
    if(!inv.rows[0]) throw new Error("Invoice not found");
    const i=inv.rows[0]; const outstanding=cents(n(i.amount)-n(i.paid)); const paymentAmount=cents(data.amount);
    if(paymentAmount<=0) throw new Error('Payment amount must be greater than zero');
    if(paymentAmount>outstanding) throw new Error(`Payment exceeds invoice outstanding balance of ${outstanding.toFixed(2)}`);
    const p=await client.query(`INSERT INTO client_payments(client_id,project_id,invoice_reference,amount,payment_date,payment_method,notes,recorded_by) VALUES($1,$2,$3,$4,COALESCE($5,CURRENT_DATE),$6,$7,$8) RETURNING *`,[i.client_id,i.project_id,i.invoice_number,paymentAmount,data.paymentDate||null,data.paymentMethod||null,data.notes||null,userId]);
    const newPaid=cents(n(i.paid)+paymentAmount); const status=newPaid>=cents(i.amount)?'Paid':'Partially Paid';
    await client.query(`UPDATE client_invoices SET status=$1,updated_at=CURRENT_TIMESTAMP WHERE id=$2`,[status,i.id]);
    await client.query('COMMIT'); return p.rows[0];
  }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
}

async function approveIssuance(requestId,userId,workerName){
  const client=await pool.connect();
  try{
    await client.query('BEGIN');
    const req=(await client.query(`SELECT * FROM material_issuance_requests WHERE id=$1 FOR UPDATE`,[requestId])).rows[0];
    if(!req) throw new Error("Material issuance request not found");
    if(req.status!=="Pending") throw new Error(`Request is already ${req.status}`);
    const items=(await client.query(`SELECT mii.*,ii.name,ii.unit,ii.unit_cost FROM material_issuance_items mii JOIN inventory_items ii ON ii.id=mii.item_id WHERE mii.request_id=$1 ORDER BY mii.item_id`,[requestId])).rows;
    if(!items.length) throw new Error("Issuance request has no items");
    for(const item of items){
      const stock=(await client.query(`SELECT * FROM warehouse_stock WHERE warehouse_id=$1 AND item_id=$2 FOR UPDATE`,[req.warehouse_id,item.item_id])).rows[0];
      if(!stock || n(stock.quantity)<n(item.quantity)) throw new Error(`Insufficient stock for ${item.name}. Available: ${stock?stock.quantity:0}`);
      await client.query(`UPDATE warehouse_stock SET quantity=quantity-$1,updated_at=CURRENT_TIMESTAMP WHERE id=$2`,[item.quantity,stock.id]);
      await client.query(`INSERT INTO inventory_transactions(warehouse_id,item_id,transaction_type,quantity,site_id,material_issuance_request_id,reference,notes,recorded_by) VALUES($1,$2,'Dispatch',$3,$4,$5,$6,$7,$8)`,[req.warehouse_id,item.item_id,item.quantity,req.site_id,requestId,`ISS-${requestId}`,`Approved issuance ${requestId}${workerName ? ` - Worker: ${workerName}` : ''}`,userId]);
      await client.query(`INSERT INTO site_material_records(site_id,item_id,received_quantity,estimated_consumption,actual_consumption,waste_quantity) VALUES($1,$2,$3,0,$3,0) ON CONFLICT(site_id,item_id) DO UPDATE SET received_quantity=site_material_records.received_quantity+EXCLUDED.received_quantity,actual_consumption=site_material_records.actual_consumption+EXCLUDED.actual_consumption,updated_at=CURRENT_TIMESTAMP`,[req.site_id,item.item_id,item.quantity]);
    }
    const r=(await client.query(`UPDATE material_issuance_requests SET status='Approved',approved_by=$1,reviewed_at=CURRENT_TIMESTAMP WHERE id=$2 RETURNING *`,[userId,requestId])).rows[0];
    await client.query('COMMIT'); return r;
  }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
}

async function rejectIssuance(requestId,userId,reason){
  if(!reason||!String(reason).trim()) throw new Error("Rejection reason is required");
  const r=await pool.query(`UPDATE material_issuance_requests SET status='Rejected',approved_by=$1,rejection_reason=$2,reviewed_at=CURRENT_TIMESTAMP WHERE id=$3 AND status='Pending' RETURNING *`,[userId,reason,requestId]);
  if(!r.rows[0]) throw new Error("Pending material issuance request not found"); return r.rows[0];
}

async function receiveMaterial(data,userId){
  const supplierName=String(data.supplierName||'').trim();
  if(supplierName.length<2) throw new Error("Supplier name is required");
  const client=await pool.connect();
  try{await client.query('BEGIN');
    const stock=(await client.query(`SELECT * FROM warehouse_stock WHERE warehouse_id=$1 AND item_id=$2 FOR UPDATE`,[data.warehouseId,data.itemId])).rows[0];
    if(stock) await client.query(`UPDATE warehouse_stock SET quantity=quantity+$1,updated_at=CURRENT_TIMESTAMP WHERE id=$2`,[data.quantity,stock.id]);
    else await client.query(`INSERT INTO warehouse_stock(warehouse_id,item_id,quantity) VALUES($1,$2,$3)`,[data.warehouseId,data.itemId,data.quantity]);
    const r=(await client.query(`INSERT INTO inventory_transactions(warehouse_id,item_id,transaction_type,quantity,supplier_name,reference,notes,recorded_by) VALUES($1,$2,'Stock In',$3,$4,$5,$6,$7) RETURNING *`,[data.warehouseId,data.itemId,data.quantity,supplierName,data.reference||null,data.notes||'Goods receipt',userId])).rows[0];
    await client.query('COMMIT');return r;
  }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
}

async function damageMaterial(data,userId){ return doStockOut(data,userId,'Damage'); }
async function wasteMaterial(data,userId){ return doStockOut(data,userId,'Waste'); }
async function doStockOut(data,userId,type){
  const client=await pool.connect();
  try{await client.query('BEGIN'); const s=(await client.query(`SELECT * FROM warehouse_stock WHERE warehouse_id=$1 AND item_id=$2 FOR UPDATE`,[data.warehouseId,data.itemId])).rows[0];
    if(!s||n(s.quantity)<n(data.quantity)) throw new Error(`Insufficient stock. Available: ${s?s.quantity:0}`);
    await client.query(`UPDATE warehouse_stock SET quantity=quantity-$1,updated_at=CURRENT_TIMESTAMP WHERE id=$2`,[data.quantity,s.id]);
    const r=(await client.query(`INSERT INTO inventory_transactions(warehouse_id,item_id,transaction_type,quantity,site_id,reference,notes,recorded_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,[data.warehouseId,data.itemId,type,data.quantity,data.siteId||null,data.reference||null,data.notes||null,userId])).rows[0];
    await client.query('COMMIT');return r;
  }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
}

async function configuredGlobalLowStockThreshold(){
  const result=await pool.query(
    `SELECT setting_value FROM system_settings WHERE setting_key='global_low_stock_threshold' LIMIT 1`
  );
  const value=Number(result.rows[0]?.setting_value ?? 0);
  return Number.isInteger(value) && value>=0 ? value : 0;
}

async function lowStock(){
  const globalThreshold=await configuredGlobalLowStockThreshold();
  // Evaluate stock independently for each warehouse. Combining quantities
  // across warehouses can hide a shortage at one location.
  return (await pool.query(`
    SELECT i.id,i.id AS item_id,i.name,i.unit,
      w.id AS warehouse_id,w.name AS warehouse_name,
      GREATEST(i.threshold,$1)::INTEGER threshold,
      i.threshold AS item_threshold,
      COALESCE(ws.quantity,0)::INTEGER quantity
    FROM warehouse_stock ws
    JOIN inventory_items i ON i.id=ws.item_id
    JOIN warehouses w ON w.id=ws.warehouse_id
    WHERE COALESCE(ws.quantity,0)<=GREATEST(i.threshold,$1)
    ORDER BY quantity ASC,w.name,i.name
  `,[globalThreshold])).rows;
}

async function projectReport(){
  return (await pool.query(`
    SELECT p.id,p.name,p.status,p.completion_percentage,p.budget,
      COUNT(DISTINCT s.id)::INTEGER sites,
      COUNT(DISTINCT pc.id)::INTEGER contractors,
      ROUND((COALESCE((SELECT SUM(cp.amount) FROM contractor_payments cp WHERE cp.project_id=p.id),0)
        + COALESCE((SELECT SUM(t.quantity*i.unit_cost) FROM inventory_transactions t JOIN inventory_items i ON i.id=t.item_id JOIN sites sx ON sx.id=t.site_id WHERE sx.project_id=p.id AND t.transaction_type IN ('Issuance','Dispatch','Stock Out','Damage','Waste')),0)
        )::NUMERIC,2) actual_cost
    FROM projects p LEFT JOIN sites s ON s.project_id=p.id LEFT JOIN project_contractors pc ON pc.project_id=p.id GROUP BY p.id ORDER BY p.id DESC`)).rows.map(x=>{x.budget=n(x.budget);x.actual_cost=n(x.actual_cost);x.variance=Number((x.budget-x.actual_cost).toFixed(2));x.variance_percentage=x.budget?Number(((x.variance/x.budget)*100).toFixed(2)):0;return x;});
}

async function financialReport(){
  const revenue=n((await pool.query(`SELECT COALESCE(SUM(amount),0) x FROM client_payments`)).rows[0].x);
  const contractor=n((await pool.query(`SELECT COALESCE(SUM(amount),0) x FROM contractor_payments`)).rows[0].x);
  const outstanding=n((await pool.query(`SELECT COALESCE(SUM(amount),0) x FROM client_invoices WHERE status <> 'Cancelled'`)).rows[0].x)-revenue;
  const monthly=(await pool.query(`SELECT TO_CHAR(month_start,'YYYY-MM') AS month, COALESCE(revenue,0)::NUMERIC(14,2) AS revenue, COALESCE(contractor_payments,0)::NUMERIC(14,2) AS contractor_payments FROM (SELECT date_trunc('month',d)::date AS month_start, SUM(rev) AS revenue, SUM(cp) AS contractor_payments FROM (SELECT payment_date AS d, amount AS rev, 0::NUMERIC AS cp FROM client_payments UNION ALL SELECT payment_date AS d, 0::NUMERIC AS rev, amount AS cp FROM contractor_payments) AS movements WHERE d IS NOT NULL GROUP BY date_trunc('month',d)::date) AS monthly ORDER BY month_start`)).rows;
  return {revenue,contractor_payments:contractor,outstanding_dues:Number(outstanding.toFixed(2)),monthly_trends:monthly};
}

async function materialReport(){
  const globalThreshold=await configuredGlobalLowStockThreshold();
  const stock=(await pool.query(`
    SELECT i.id,i.name,i.unit,
      GREATEST(i.threshold,$1)::INTEGER threshold,
      i.threshold AS item_threshold,
      COALESCE(SUM(ws.quantity),0)::INTEGER stock
    FROM inventory_items i
    LEFT JOIN warehouse_stock ws ON ws.item_id=i.id
    GROUP BY i.id
    ORDER BY i.name
  `,[globalThreshold])).rows;
  const consumption=(await pool.query(`SELECT s.id site_id,s.name site_name,i.id item_id,i.name item_name,smr.received_quantity,smr.estimated_consumption,smr.actual_consumption,smr.waste_quantity,(smr.received_quantity-smr.actual_consumption-smr.waste_quantity) unexplained_difference FROM site_material_records smr JOIN sites s ON s.id=smr.site_id JOIN inventory_items i ON i.id=smr.item_id ORDER BY s.name,i.name`)).rows;
  const movements=(await pool.query(`SELECT t.*,w.name warehouse_name,i.name item_name,s.name site_name,u.full_name recorded_by_name FROM inventory_transactions t JOIN warehouses w ON w.id=t.warehouse_id JOIN inventory_items i ON i.id=t.item_id LEFT JOIN sites s ON s.id=t.site_id LEFT JOIN users u ON u.id=t.recorded_by ORDER BY t.id DESC`)).rows;
  return {stock,consumption,movements,low_stock:await lowStock()};
}

async function generatePayroll(year,month,userId){
  const client=await pool.connect();
  try{
    await client.query('BEGIN');

    const numericYear=Number(year);
    const numericMonth=Number(month);
    if(!Number.isInteger(numericYear)||!Number.isInteger(numericMonth)||numericMonth<1||numericMonth>12){
      throw new Error("A valid payroll year and month are required");
    }

    // HR Builders operates Monday-Friday. Saturday and Sunday are non-working days.
    // Use Pakistan's local date so the payroll cutoff matches the business timezone.
    const todayParts=new Intl.DateTimeFormat('en-CA',{
      timeZone:'Asia/Karachi',year:'numeric',month:'2-digit',day:'2-digit'
    }).formatToParts(new Date()).reduce((parts,p)=>{
      if(p.type!=='literal') parts[p.type]=p.value;
      return parts;
    },{});
    const today=`${todayParts.year}-${todayParts.month}-${todayParts.day}`;
    const startDate=`${numericYear}-${String(numericMonth).padStart(2,'0')}-01`;
    const calendarDays=new Date(Date.UTC(numericYear,numericMonth,0)).getUTCDate();
    const endDate=`${numericYear}-${String(numericMonth).padStart(2,'0')}-${String(calendarDays).padStart(2,'0')}`;
    const currentMonth=today.slice(0,7);
    const selectedMonth=`${numericYear}-${String(numericMonth).padStart(2,'0')}`;

    if(selectedMonth>currentMonth) throw new Error("Payroll cannot be generated for a future month");

    let monthlyWorkingDays=0;
    for(let day=1;day<=calendarDays;day++){
      const weekday=new Date(Date.UTC(numericYear,numericMonth-1,day)).getUTCDay();
      if(weekday>=1&&weekday<=5) monthlyWorkingDays++;
    }

    const period=(await client.query(`INSERT INTO payroll_periods(year,month,status,prepared_by) VALUES($1,$2,'Draft',$3) ON CONFLICT(year,month) DO UPDATE SET prepared_by=EXCLUDED.prepared_by,updated_at=CURRENT_TIMESTAMP RETURNING *`,[numericYear,numericMonth,userId])).rows[0];
    if(['Approved','Paid'].includes(period.status)) throw new Error('An approved or paid payroll period cannot be regenerated');

    // A current month cannot be finalized until it has ended. Future dates are
    // not treated as missing attendance, and stale lines are not left visible.
    if(selectedMonth===currentMonth&&today<endDate){
      await client.query(`DELETE FROM payroll_records WHERE payroll_period_id=$1`,[period.id]);
      const message=`Payroll for ${selectedMonth} can be prepared after the month ends (${endDate}). Saturdays and Sundays are excluded from attendance.`;
      await client.query(`UPDATE payroll_periods SET status='Draft',rejection_reason=$1,updated_at=CURRENT_TIMESTAMP WHERE id=$2`,[message,period.id]);
      await client.query('COMMIT');
      return {locked:true,period_in_progress:true,period_id:period.id,period_end_date:endDate,message};
    }

    const employees=(await client.query(`SELECT * FROM employees WHERE is_active=true ORDER BY id`)).rows;
    const missing=[]; const calculated=[];
    for(const e of employees){
      // Daily-rate pay uses the site-specific override on each Present day.
      const a=e.payment_type==='Daily Rate'
        ? (await client.query(
            `SELECT
                COUNT(*) FILTER (WHERE att.status='Present')::INTEGER AS present,
                COUNT(*) FILTER (WHERE att.status='Absent')::INTEGER AS absent,
                COALESCE(SUM(
                    CASE WHEN att.status='Present'
                    THEN COALESCE(site_rate.daily_rate_override,$4::numeric,0)
                    ELSE 0 END
                ),0) AS daily_gross
             FROM attendance att
             LEFT JOIN LATERAL (
                SELECT esa.daily_rate_override
                FROM employee_site_assignments esa
                WHERE esa.employee_id=att.employee_id
                  AND esa.site_id=att.site_id
                  AND esa.start_date<=att.attendance_date
                  AND (esa.end_date IS NULL OR esa.end_date>=att.attendance_date)
                ORDER BY esa.start_date DESC,esa.id DESC
                LIMIT 1
             ) site_rate ON TRUE
             WHERE att.employee_id=$1
               AND att.attendance_date BETWEEN $2 AND $3
               AND EXTRACT(DOW FROM att.attendance_date) BETWEEN 1 AND 5`,
            [e.id,startDate,endDate,e.daily_rate]
          )).rows[0]
        : (await client.query(
            `SELECT
                COUNT(*) FILTER(WHERE status='Present')::INTEGER present,
                COUNT(*) FILTER(WHERE status='Absent')::INTEGER absent
             FROM attendance
             WHERE employee_id=$1 AND attendance_date BETWEEN $2 AND $3
               AND EXTRACT(DOW FROM attendance_date) BETWEEN 1 AND 5`,
            [e.id,startDate,endDate]
          )).rows[0];

      const present=n(a.present);
      // A weekday without an attendance row is treated as an absent day.
      // This lets payroll complete while ensuring unrecorded workdays are
      // deducted for salaried staff and unpaid for daily-rate staff.
      const absent=Math.max(n(a.absent),monthlyWorkingDays-present);

      // Option B: monthly salary's daily equivalent uses the actual number
      // of Monday-Friday working days in the selected month, not a fixed 26.
      const dailyEquivalent=monthlyWorkingDays>0?n(e.monthly_gross)/monthlyWorkingDays:0;
      const gross=e.payment_type==='Daily Rate' ? n(a.daily_gross) : n(e.monthly_gross);
      const deductions=e.payment_type==='Daily Rate' ? 0 : cents(dailyEquivalent*absent);
      const net=Math.max(0,cents(gross-deductions));
      calculated.push({employeeId:e.id,present,absent,gross:cents(gross),deductions,net});
    }

    for(const row of calculated){
      await client.query(`INSERT INTO payroll_records(payroll_period_id,employee_id,working_days,present_days,absent_days,gross_salary,total_deductions,net_pay) VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(payroll_period_id,employee_id) DO UPDATE SET working_days=EXCLUDED.working_days,present_days=EXCLUDED.present_days,absent_days=EXCLUDED.absent_days,gross_salary=EXCLUDED.gross_salary,total_deductions=EXCLUDED.total_deductions,net_pay=EXCLUDED.net_pay`,[period.id,row.employeeId,monthlyWorkingDays,row.present,row.absent,row.gross,row.deductions,row.net]);
    }
    await client.query(`UPDATE payroll_periods SET status='Prepared',rejection_reason=NULL,updated_at=CURRENT_TIMESTAMP WHERE id=$1`,[period.id]);
    await client.query('COMMIT');
    return {locked:false,period_id:period.id,working_days:monthlyWorkingDays,salary_divisor:monthlyWorkingDays};
  }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
}
async function approvePayroll(periodId,userId){
 const client=await pool.connect();
 try{
  await client.query("BEGIN");
  const period=(await client.query("SELECT * FROM payroll_periods WHERE id=$1 FOR UPDATE",[periodId])).rows[0];
  if(!period)throw new Error("Payroll period not found");
  if(period.status!=="Prepared"&&period.status!=="Under Review")throw new Error("Payroll must be Prepared or Under Review before approval");
  const recordCount=Number((await client.query("SELECT COUNT(*)::INTEGER AS count FROM payroll_records WHERE payroll_period_id=$1",[periodId])).rows[0].count);
  if(recordCount===0)throw new Error("Payroll cannot be approved because it has no employee records");
  const approved=(await client.query("UPDATE payroll_periods SET status='Approved',approved_by=$1,approved_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE id=$2 RETURNING *",[userId,periodId])).rows[0];
  await client.query("COMMIT");
  return approved;
 }catch(error){await client.query("ROLLBACK");throw error;}finally{client.release();}
}
async function rejectPayroll(periodId,userId,reason){
 const rejectionReason=String(reason||'').trim();
 if(!rejectionReason) throw new Error("Payroll rejection reason is required");
 const client=await pool.connect();
 try{
  await client.query("BEGIN");
  const period=(await client.query("SELECT * FROM payroll_periods WHERE id=$1 FOR UPDATE",[periodId])).rows[0];
  if(!period) throw new Error("Payroll period not found");
  if(!["Prepared","Under Review"].includes(period.status)) throw new Error("Only Prepared or Under Review payroll can be rejected");
  const recordCount=Number((await client.query("SELECT COUNT(*)::INTEGER AS count FROM payroll_records WHERE payroll_period_id=$1",[periodId])).rows[0].count);
  if(recordCount===0) throw new Error("Payroll cannot be rejected because it has no employee records");
  const rejected=(await client.query(
   "UPDATE payroll_periods SET status='Draft',rejection_reason=$1,approved_by=NULL,approved_at=NULL,updated_at=CURRENT_TIMESTAMP WHERE id=$2 RETURNING *",
   [rejectionReason,periodId]
  )).rows[0];
  await client.query("COMMIT");
  return rejected;
 }catch(error){await client.query("ROLLBACK");throw error;}finally{client.release();}
}
async function payPayroll(periodId){
 const client=await pool.connect(); try{await client.query('BEGIN');
  const p=(await client.query(`SELECT * FROM payroll_periods WHERE id=$1 FOR UPDATE`,[periodId])).rows[0]; if(!p)throw new Error("Payroll period not found"); if(p.status!=="Approved")throw new Error("Only approved payroll can be marked Paid");
  const records=(await client.query(`SELECT id FROM payroll_records WHERE payroll_period_id=$1`,[periodId])).rows;
  if(!records.length)throw new Error("Payroll has no employee records");
  for(const r of records) await client.query(`INSERT INTO payslips(payroll_record_id) VALUES($1) ON CONFLICT(payroll_record_id) DO NOTHING`,[r.id]);
  const out=(await client.query(`UPDATE payroll_periods SET status='Paid',updated_at=CURRENT_TIMESTAMP WHERE id=$1 RETURNING *`,[periodId])).rows[0];
  await client.query('COMMIT'); return out;
 }catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}
}
async function payrollReport(){return (await pool.query(`SELECT pp.id period_id,pp.year,pp.month,pp.status,pr.id payroll_record_id,e.id employee_id,e.full_name,pr.working_days,pr.present_days,pr.absent_days,pr.gross_salary,pr.total_deductions,pr.net_pay FROM payroll_periods pp LEFT JOIN payroll_records pr ON pr.payroll_period_id=pp.id LEFT JOIN employees e ON e.id=pr.employee_id ORDER BY pp.year DESC,pp.month DESC,e.full_name`)).rows;}

async function dashboard(){
 const active=n((await pool.query(`SELECT COUNT(*) x FROM projects WHERE status='Active'`)).rows[0].x);
 const pending=n((await pool.query(`SELECT COUNT(*) x FROM material_issuance_requests WHERE status='Pending'`)).rows[0].x);
 const low=await lowStock();
 const recent=(await pool.query(`SELECT id,action,table_name,record_id,created_at FROM audit_logs ORDER BY id DESC LIMIT 10`)).rows;
 return {active_projects:active,pending_approvals:pending,low_stock_alerts:low,recent_activity:recent};
}

async function siteConsumption(siteId){
 return (await pool.query(`SELECT smr.*,i.name item_name,i.unit,(smr.received_quantity-smr.actual_consumption-smr.waste_quantity) unexplained_difference FROM site_material_records smr JOIN inventory_items i ON i.id=smr.item_id WHERE smr.site_id=$1 ORDER BY i.name`,[siteId])).rows;
}

module.exports={clientStatement,contractorStatement,createInvoice,recordClientPayment,approveIssuance,rejectIssuance,receiveMaterial,damageMaterial,wasteMaterial,lowStock,projectReport,financialReport,materialReport,generatePayroll,approvePayroll,rejectPayroll,payPayroll,payrollReport,dashboard,siteConsumption};
