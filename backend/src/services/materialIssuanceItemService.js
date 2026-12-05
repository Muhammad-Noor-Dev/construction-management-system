const repository =
    require("../repositories/materialIssuanceItemRepository");
const pool = require("../config/database");


// CREATE
const createItem = async (data, userId) => {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const request = (await client.query(
            "SELECT id, requested_by, status FROM material_issuance_requests WHERE id = $1 FOR UPDATE",
            [data.request_id]
        )).rows[0];
        if (!request) throw new Error("Material issuance request not found");
        if (Number(request.requested_by) !== Number(userId)) throw new Error("You can only add items to your own material request");
        if (request.status !== "Draft") throw new Error(`Cannot add items to a ${request.status.toLowerCase()} request`);

        const item = (await client.query(
            "SELECT id FROM inventory_items WHERE id = $1",
            [data.item_id]
        )).rows[0];
        if (!item) throw new Error("Inventory item not found");

        const created = (await client.query(
            "INSERT INTO material_issuance_items (request_id, item_id, quantity) VALUES ($1, $2, $3) RETURNING id, request_id, item_id, quantity",
            [data.request_id, data.item_id, data.quantity]
        )).rows[0];
        await client.query("COMMIT");
        return created;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};


// GET ALL
const getAllItems = async () => {

    return repository.findAllItems();
};


// GET BY REQUEST
const getItemsByRequest = async (
    requestId
) => {

    const request =
        await repository.findRequest(
            requestId
        );


    if (!request) {

        throw new Error(
            "Material issuance request not found"
        );
    }


    return repository.findItemsByRequestId(
        requestId
    );
};


// GET ONE
const getItemById = async (
    id
) => {

    const item =
        await repository.findItemById(id);


    if (!item) {

        throw new Error(
            "Material issuance item not found"
        );
    }


    return item;
};


// DELETE
const deleteItem = async (
    id,
    userId
) => {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const existingItem = (await client.query(
            "SELECT id, request_id FROM material_issuance_items WHERE id = $1 FOR UPDATE",
            [id]
        )).rows[0];
        if (!existingItem) throw new Error("Material issuance item not found");

        const request = (await client.query(
            "SELECT id, requested_by, status FROM material_issuance_requests WHERE id = $1 FOR UPDATE",
            [existingItem.request_id]
        )).rows[0];
        if (!request) throw new Error("Material issuance request not found");
        if (Number(request.requested_by) !== Number(userId)) throw new Error("You can only remove items from your own material request");
        if (request.status !== "Draft") throw new Error(`Cannot remove items from a ${request.status.toLowerCase()} request`);

        const deleted = (await client.query(
            "DELETE FROM material_issuance_items WHERE id = $1 RETURNING id, request_id, item_id, quantity",
            [id]
        )).rows[0];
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
    createItem,
    getAllItems,
    getItemsByRequest,
    getItemById,
    deleteItem
};