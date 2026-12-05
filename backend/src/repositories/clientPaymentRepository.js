const pool = require("../config/database");


// Create payment
const createClientPayment = async ({
    clientId,
    projectId,
    invoiceReference,
    amount,
    paymentDate,
    paymentMethod,
    notes,
    recordedBy
}) => {

    const result = await pool.query(
        `
        INSERT INTO client_payments (
            client_id,
            project_id,
            invoice_reference,
            amount,
            payment_date,
            payment_method,
            notes,
            recorded_by
        )
        VALUES ($1, $2, $3, $4, COALESCE($5, CURRENT_DATE), $6, $7, $8)
        RETURNING
            id,
            client_id,
            project_id,
            invoice_reference,
            amount,
            payment_date,
            payment_method,
            notes,
            recorded_by,
            created_at
        `,
        [
            clientId,
            projectId ?? null,
            invoiceReference ?? null,
            amount,
            paymentDate ?? null,
            paymentMethod ?? null,
            notes ?? null,
            recordedBy ?? null
        ]
    );

    return result.rows[0];
};


// Get all payments
const findAllClientPayments = async () => {

    const result = await pool.query(
        `
        SELECT
            cp.id,

            cp.client_id,
            c.name AS client_name,

            cp.project_id,
            p.name AS project_name,

            cp.invoice_reference,
            cp.amount,
            cp.payment_date,
            cp.payment_method,
            cp.notes,

            cp.recorded_by,
            u.full_name AS recorded_by_name,

            cp.created_at

        FROM client_payments cp

        INNER JOIN clients c
            ON cp.client_id = c.id

        LEFT JOIN projects p
            ON cp.project_id = p.id

        LEFT JOIN users u
            ON cp.recorded_by = u.id

        ORDER BY cp.id DESC
        `
    );

    return result.rows;
};


// Get payment by ID
const findClientPaymentById = async (id) => {

    const result = await pool.query(
        `
        SELECT
            cp.id,

            cp.client_id,
            c.name AS client_name,

            cp.project_id,
            p.name AS project_name,

            cp.invoice_reference,
            cp.amount,
            cp.payment_date,
            cp.payment_method,
            cp.notes,

            cp.recorded_by,
            u.full_name AS recorded_by_name,

            cp.created_at

        FROM client_payments cp

        INNER JOIN clients c
            ON cp.client_id = c.id

        LEFT JOIN projects p
            ON cp.project_id = p.id

        LEFT JOIN users u
            ON cp.recorded_by = u.id

        WHERE cp.id = $1

        LIMIT 1
        `,
        [id]
    );

    return result.rows[0] || null;
};


// Check client exists
const clientExists = async (clientId) => {

    const result = await pool.query(
        `
        SELECT id
        FROM clients
        WHERE id = $1
        LIMIT 1
        `,
        [clientId]
    );

    return result.rows.length > 0;
};


// Check project exists
const projectExists = async (projectId) => {

    const result = await pool.query(
        `
        SELECT id
        FROM projects
        WHERE id = $1
        LIMIT 1
        `,
        [projectId]
    );

    return result.rows.length > 0;
};


// Check project belongs to client
const projectBelongsToClient = async (
    projectId,
    clientId
) => {

    const result = await pool.query(
        `
        SELECT id
        FROM projects
        WHERE id = $1
          AND client_id = $2
        LIMIT 1
        `,
        [
            projectId,
            clientId
        ]
    );

    return result.rows.length > 0;
};


// Recalculate an invoice after its payment rows change. Cancelled invoices remain cancelled.
const syncInvoiceStatus = async (client, invoiceNumber) => {
    await client.query(
        `UPDATE client_invoices i
         SET status = CASE
             WHEN COALESCE((SELECT SUM(p.amount) FROM client_payments p WHERE p.invoice_reference = i.invoice_number), 0) >= i.amount THEN 'Paid'
             WHEN COALESCE((SELECT SUM(p.amount) FROM client_payments p WHERE p.invoice_reference = i.invoice_number), 0) > 0 THEN 'Partially Paid'
             ELSE 'Unpaid'
         END,
         updated_at = CURRENT_TIMESTAMP
         WHERE i.invoice_number = $1 AND i.status <> 'Cancelled'`,
        [invoiceNumber]
    );
};


// Update a payment and synchronize both affected invoice statuses atomically.
const updateClientPayment = async (id, data) => {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const existing = (await client.query(
            `SELECT * FROM client_payments WHERE id = $1 FOR UPDATE`,
            [id]
        )).rows[0];
        if (!existing) throw new Error("Client payment not found");

        if (!data.invoiceReference) throw new Error("Invoice reference is required");
        const amount = Math.round((Number(data.amount) + Number.EPSILON) * 100) / 100;
        if (!Number.isFinite(amount) || amount <= 0) throw new Error("Payment amount must be greater than zero");

        const invoiceNumbers = [...new Set([existing.invoice_reference, data.invoiceReference])].sort();
        const invoices = (await client.query(
            `SELECT * FROM client_invoices WHERE invoice_number = ANY($1::text[]) ORDER BY invoice_number FOR UPDATE`,
            [invoiceNumbers]
        )).rows;
        const target = invoices.find(i => i.invoice_number === data.invoiceReference);
        if (!target) throw new Error("Invoice not found");
        if (target.status === "Cancelled") throw new Error("Payments cannot be assigned to a cancelled invoice");
        if (Number(target.client_id) !== Number(data.clientId)) throw new Error("Selected invoice does not belong to the selected client");

        const paid = Number((await client.query(
            `SELECT COALESCE(SUM(amount), 0) AS paid FROM client_payments WHERE invoice_reference = $1 AND id <> $2`,
            [target.invoice_number, id]
        )).rows[0].paid || 0);
        const outstanding = Math.round((Number(target.amount) - paid + Number.EPSILON) * 100) / 100;
        if (amount > outstanding) throw new Error(`Payment exceeds invoice outstanding balance of ${outstanding.toFixed(2)}`);

        const updated = (await client.query(
            `UPDATE client_payments
             SET client_id = $1, project_id = $2, invoice_reference = $3, amount = $4,
                 payment_date = COALESCE($5, payment_date), payment_method = $6, notes = $7
             WHERE id = $8
             RETURNING id, client_id, project_id, invoice_reference, amount, payment_date, payment_method, notes, recorded_by, created_at`,
            [target.client_id, target.project_id, target.invoice_number, amount, data.paymentDate ?? null, data.paymentMethod ?? null, data.notes ?? null, id]
        )).rows[0];

        for (const invoiceNumber of invoiceNumbers) await syncInvoiceStatus(client, invoiceNumber);
        await client.query("COMMIT");
        return updated;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};


// Delete a payment and restore the invoice status/balance atomically.
const deleteClientPayment = async (id) => {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const existing = (await client.query(
            `SELECT * FROM client_payments WHERE id = $1 FOR UPDATE`,
            [id]
        )).rows[0];
        if (!existing) throw new Error("Client payment not found");

        const deleted = (await client.query(
            `DELETE FROM client_payments WHERE id = $1
             RETURNING id, client_id, project_id, invoice_reference, amount, payment_date, payment_method, notes, recorded_by, created_at`,
            [id]
        )).rows[0];
        if (existing.invoice_reference) await syncInvoiceStatus(client, existing.invoice_reference);
        await client.query("COMMIT");
        return deleted;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

module.exports = {
    createClientPayment,
    findAllClientPayments,
    findClientPaymentById,
    clientExists,
    projectExists,
    projectBelongsToClient,
    updateClientPayment,
    deleteClientPayment
};