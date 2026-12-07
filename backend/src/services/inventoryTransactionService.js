const pool = require("../config/database");

const repository =
    require("../repositories/inventoryTransactionRepository");


const IN_STOCK_TYPES = [
    "Stock In",
    "Transfer In"
];

const OUT_STOCK_TYPES = [
    "Stock Out",
    "Issuance",
    "Dispatch",
    "Damage",
    "Waste",
    "Transfer Out"
];


const createTransaction = async (data) => {

    const client = await pool.connect();

    try {

        await client.query("BEGIN");



        const warehouseExists =
            await repository.warehouseExists(
                data.warehouse_id,
                client
            );

        if (!warehouseExists) {

            throw new Error(
                "Warehouse not found"
            );
        }



        const itemExists =
            await repository.itemExists(
                data.item_id,
                client
            );

        if (!itemExists) {

            throw new Error(
                "Inventory item not found"
            );
        }



        const siteExists =
            await repository.siteExists(
                data.site_id,
                client
            );

        if (!siteExists) {

            throw new Error(
                "Site not found"
            );
        }



        let stock =
            await repository.getStockForUpdate(
                data.warehouse_id,
                data.item_id,
                client
            );


        let currentQuantity = 0;

        if (stock) {

            currentQuantity =
                stock.quantity;

        }



        const isStockIn =
            IN_STOCK_TYPES.includes(
                data.transaction_type
            );

        const isStockOut =
            OUT_STOCK_TYPES.includes(
                data.transaction_type
            );

        if (data.transaction_type === "Stock In" && !String(data.supplier_name || "").trim()) {
            throw new Error("Supplier name is required for Stock In transactions");
        }

        let newQuantity;


        if (isStockIn) {

            newQuantity =
                currentQuantity +
                data.quantity;

        } else if (isStockOut) {

            if (
                currentQuantity <
                data.quantity
            ) {

                throw new Error(
                    `Insufficient stock. Available: ${currentQuantity}, requested: ${data.quantity}`
                );
            }


            newQuantity =
                currentQuantity -
                data.quantity;

        } else {

            throw new Error(
                "Invalid transaction type"
            );
        }



        if (!stock) {

            if (isStockOut) {

                throw new Error(
                    "No stock record exists for this warehouse and item"
                );
            }


            stock =
                await repository.createStockRecord(
                    data.warehouse_id,
                    data.item_id,
                    newQuantity,
                    client
                );

        } else {

            await repository.updateStockQuantity(
                stock.id,
                newQuantity,
                client
            );
        }



        const transaction =
            await repository.createTransaction(
                data,
                client
            );


        await client.query("COMMIT");


        return transaction;

    } catch (error) {

        await client.query("ROLLBACK");

        throw error;

    } finally {

        client.release();
    }
};


const getAllTransactions = async () => {

    return repository.findAllTransactions();
};


const getTransactionById = async (id) => {

    const transaction =
        await repository.findTransactionById(id);

    if (!transaction) {

        throw new Error(
            "Inventory transaction not found"
        );
    }

    return transaction;
};


module.exports = {
    createTransaction,
    getAllTransactions,
    getTransactionById
};