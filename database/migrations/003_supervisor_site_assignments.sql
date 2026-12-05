-- Assign each Supervisor login to one or more sites.
-- Run once against the existing cms_database. This does not reset or alter existing records.
BEGIN;

CREATE TABLE IF NOT EXISTS supervisor_site_assignments (
    id SERIAL PRIMARY KEY,
    supervisor_user_id INTEGER NOT NULL,
    site_id INTEGER NOT NULL,
    assigned_by INTEGER,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_supervisor_site_user
        FOREIGN KEY (supervisor_user_id)
        REFERENCES users(id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    CONSTRAINT fk_supervisor_site_site
        FOREIGN KEY (site_id)
        REFERENCES sites(id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    CONSTRAINT fk_supervisor_site_assigned_by
        FOREIGN KEY (assigned_by)
        REFERENCES users(id)
        ON UPDATE CASCADE
        ON DELETE SET NULL,

    CONSTRAINT uq_supervisor_site
        UNIQUE (supervisor_user_id, site_id)
);

CREATE INDEX IF NOT EXISTS idx_supervisor_site_user
    ON supervisor_site_assignments(supervisor_user_id);

CREATE INDEX IF NOT EXISTS idx_supervisor_site_site
    ON supervisor_site_assignments(site_id);

COMMIT;
