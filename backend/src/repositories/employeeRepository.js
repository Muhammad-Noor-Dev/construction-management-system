const pool = require("../config/database");

const employeeFields = `
    id,
    full_name,
    cnic,
    phone,
    email,
    address,
    job_title,
    hire_date,
    is_active,
    created_at,
    updated_at
`;

const createEmployee = async ({ fullName, cnic, phone, email, address, jobTitle, hireDate }) => {
    const result = await pool.query(
        `
        INSERT INTO employees (
            full_name, cnic, phone, email, address, job_title, hire_date
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING ${employeeFields}
        `,
        [fullName, cnic, phone, email, address, jobTitle, hireDate]
    );
    return result.rows[0];
};

const findAllEmployees = async () => {
    const result = await pool.query(
        `SELECT ${employeeFields} FROM employees ORDER BY id DESC`
    );
    return result.rows;
};

const findEmployeeById = async (id) => {
    const result = await pool.query(
        `SELECT ${employeeFields} FROM employees WHERE id = $1 LIMIT 1`,
        [id]
    );
    return result.rows[0] || null;
};

const findEmployeeByCnic = async (cnic) => {
    const result = await pool.query(
        `SELECT ${employeeFields} FROM employees WHERE cnic = $1 LIMIT 1`,
        [cnic]
    );
    return result.rows[0] || null;
};

const updateEmployee = async (id, { fullName, cnic, phone, email, address, jobTitle, hireDate }) => {
    const result = await pool.query(
        `
        UPDATE employees
        SET
            full_name = $1,
            cnic = $2,
            phone = $3,
            email = $4,
            address = $5,
            job_title = $6,
            hire_date = $7,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $8
        RETURNING ${employeeFields}
        `,
        [fullName, cnic, phone, email, address, jobTitle, hireDate, id]
    );
    return result.rows[0] || null;
};

const deactivateEmployee = async (id) => {
    const result = await pool.query(
        `
        UPDATE employees
        SET is_active = false, updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
        RETURNING ${employeeFields}
        `,
        [id]
    );
    return result.rows[0] || null;
};

module.exports = {
    createEmployee,
    findAllEmployees,
    findEmployeeById,
    findEmployeeByCnic,
    updateEmployee,
    deactivateEmployee
};
