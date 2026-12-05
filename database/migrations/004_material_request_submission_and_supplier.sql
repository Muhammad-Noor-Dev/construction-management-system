-- Material request submission and stock receiving details.
-- Safe to run on an existing database; existing Pending/Approved/Rejected rows remain unchanged.

ALTER TABLE material_issuance_requests
    DROP CONSTRAINT IF EXISTS chk_issuance_request_status;

ALTER TABLE material_issuance_requests
    ADD CONSTRAINT chk_issuance_request_status
    CHECK (status IN ('Draft', 'Pending', 'Approved', 'Rejected'));

ALTER TABLE inventory_transactions
    ADD COLUMN IF NOT EXISTS supplier_name VARCHAR(200);
