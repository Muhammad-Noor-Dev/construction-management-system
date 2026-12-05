const pool = require("../config/database");

const findSupervisor = async (userId) => {
    const result = await pool.query(
        `SELECT u.id
         FROM users u
         INNER JOIN roles r ON r.id = u.role_id
         WHERE u.id = $1 AND r.name = 'Supervisor' AND u.is_active = true
         LIMIT 1`,
        [userId]
    );
    return result.rows[0] || null;
};

const siteExists = async (siteId) => {
    const result = await pool.query(
        "SELECT id FROM sites WHERE id = $1 LIMIT 1",
        [siteId]
    );
    return result.rows.length > 0;
};

const findDuplicate = async (supervisorUserId, siteId) => {
    const result = await pool.query(
        `SELECT id FROM supervisor_site_assignments
         WHERE supervisor_user_id = $1 AND site_id = $2 LIMIT 1`,
        [supervisorUserId, siteId]
    );
    return result.rows[0] || null;
};

const create = async (supervisorUserId, siteId, assignedBy) => {
    const result = await pool.query(
        `INSERT INTO supervisor_site_assignments
            (supervisor_user_id, site_id, assigned_by)
         VALUES ($1, $2, $3)
         RETURNING id, supervisor_user_id, site_id, assigned_by, created_at`,
        [supervisorUserId, siteId, assignedBy]
    );
    return result.rows[0];
};

const findAll = async () => {
    const result = await pool.query(
        `SELECT
            ssa.id,
            ssa.supervisor_user_id,
            u.full_name AS supervisor_name,
            u.email AS supervisor_email,
            ssa.site_id,
            s.name AS site_name,
            p.name AS project_name,
            ssa.assigned_by,
            ssa.created_at
         FROM supervisor_site_assignments ssa
         INNER JOIN users u ON u.id = ssa.supervisor_user_id
         INNER JOIN sites s ON s.id = ssa.site_id
         INNER JOIN projects p ON p.id = s.project_id
         ORDER BY u.full_name, p.name, s.name`
    );
    return result.rows;
};

const remove = async (id) => {
    const result = await pool.query(
        `DELETE FROM supervisor_site_assignments
         WHERE id = $1
         RETURNING id, supervisor_user_id, site_id`,
        [id]
    );
    return result.rows[0] || null;
};

module.exports = { findSupervisor, siteExists, findDuplicate, create, findAll, remove };
