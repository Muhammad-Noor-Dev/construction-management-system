const repository =
    require("../repositories/materialIssuanceRequestRepository");
const pool = require("../config/database");


// CREATE
const createRequest = async (
    data,
    requestedBy
) => {

    // Check site
    const siteExists =
        await repository.siteExists(
            data.site_id
        );

    if (!siteExists) {

        throw new Error(
            "Site not found"
        );
    }


    // Check warehouse
    const warehouseExists =
        await repository.warehouseExists(
            data.warehouse_id
        );

    if (!warehouseExists) {

        throw new Error(
            "Warehouse not found"
        );
    }


    return repository.createRequest({

        site_id: data.site_id,

        warehouse_id:
            data.warehouse_id,

        requested_by:
            requestedBy
    });
};


// SUBMIT: move a completed Draft request into the Pending approval queue
const submitRequest = async (id, requestedBy) => {
    const requestId = Number(id);
    const userId = Number(requestedBy);
    if (!Number.isInteger(requestId) || requestId <= 0) throw new Error("Invalid material issuance request ID");
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const request = (await client.query(
            "SELECT * FROM material_issuance_requests WHERE id = $1 FOR UPDATE",
            [requestId]
        )).rows[0];
        if (!request) throw new Error("Material issuance request not found");
        if (Number(request.requested_by) !== userId) throw new Error("You can only submit your own material request");
        if (request.status !== "Draft") throw new Error(`Only Draft requests can be submitted (current status: ${request.status})`);

        const items = (await client.query(
            "SELECT mii.item_id, mii.quantity, ii.name FROM material_issuance_items mii JOIN inventory_items ii ON ii.id = mii.item_id WHERE mii.request_id = $1 ORDER BY mii.item_id",
            [requestId]
        )).rows;
        if (!items.length) throw new Error("Add at least one material item before submitting the request");

        for (const item of items) {
            const stock = (await client.query(
                "SELECT quantity FROM warehouse_stock WHERE warehouse_id = $1 AND item_id = $2 FOR UPDATE",
                [request.warehouse_id, item.item_id]
            )).rows[0];
            const available = Number(stock?.quantity || 0);
            if (available < Number(item.quantity)) {
                throw new Error(`Insufficient stock for ${item.name}. Available: ${available}, requested: ${item.quantity}`);
            }
        }

        const submitted = (await client.query(
            "UPDATE material_issuance_requests SET status = 'Pending', rejection_reason = NULL WHERE id = $1 AND status = 'Draft' RETURNING *",
            [requestId]
        )).rows[0];
        if (!submitted) throw new Error("Request could not be submitted");
        await client.query("COMMIT");
        return submitted;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};


// GET ALL
const getAllRequests = async () => {

    return repository.findAllRequests();
};


// GET ONE
const getRequestById = async (id) => {

    const request =
        await repository.findRequestById(id);

    if (!request) {

        throw new Error(
            "Material issuance request not found"
        );
    }

    return request;
};


// APPROVE
const approveRequest = async (
    id,
    approvedBy
) => {

    const request =
        await repository.findRequestRaw(id);


    if (!request) {

        throw new Error(
            "Material issuance request not found"
        );
    }


    if (request.status !== "Pending") {

        throw new Error(
            `Request is already ${request.status}`
        );
    }


    const approved =
        await repository.approveRequest(
            id,
            approvedBy
        );


    if (!approved) {

        throw new Error(
            "Unable to approve request"
        );
    }


    return approved;
};


// REJECT
const rejectRequest = async (
    id,
    approvedBy,
    rejectionReason
) => {

    const request =
        await repository.findRequestRaw(id);


    if (!request) {

        throw new Error(
            "Material issuance request not found"
        );
    }


    if (request.status !== "Pending") {

        throw new Error(
            `Request is already ${request.status}`
        );
    }


    const rejected =
        await repository.rejectRequest(
            id,
            approvedBy,
            rejectionReason
        );


    if (!rejected) {

        throw new Error(
            "Unable to reject request"
        );
    }


    return rejected;
};


module.exports = {
    createRequest,
    submitRequest,
    getAllRequests,
    getRequestById,
    approveRequest,
    rejectRequest
};