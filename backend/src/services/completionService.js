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

module.exports={clientStatement,contractorStatement,createInvoice,recordClientPayment,approveIssuance,rejectIssuance,receiveMaterial,damageMaterial,wasteMaterial,lowStock,dashboard,siteConsumption};
