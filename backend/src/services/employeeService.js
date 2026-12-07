const employeeRepository = require("../repositories/employeeRepository");


const createEmployee = async (data) => {
    const {
        fullName,
        cnic,
        phone,
        email,
        address,
        jobTitle,
        hireDate
    } = data;

    // Check whether CNIC already exists
    const existingEmployee =
        await employeeRepository.findEmployeeByCnic(cnic);

    if (existingEmployee) {
        throw new Error(
            "An employee with this CNIC already exists"
        );
    }

    const employee =
        await employeeRepository.createEmployee({
            fullName,
            cnic,
            phone,
            email,
            address,
            jobTitle,
            hireDate
        });

    return employee;
};


const getAllEmployees = async () => {
    return await employeeRepository.findAllEmployees();
};


const getEmployeeById = async (id) => {
    const employee =
        await employeeRepository.findEmployeeById(id);

    if (!employee) {
        throw new Error("Employee not found");
    }

    return employee;
};


const updateEmployee = async (id, data) => {
    const existingEmployee =
        await employeeRepository.findEmployeeById(id);

    if (!existingEmployee) {
        throw new Error("Employee not found");
    }

    // Check whether another employee already uses this CNIC
    const employeeWithCnic =
        await employeeRepository.findEmployeeByCnic(data.cnic);

    if (
        employeeWithCnic &&
        employeeWithCnic.id !== Number(id)
    ) {
        throw new Error(
            "Another employee with this CNIC already exists"
        );
    }

    return await employeeRepository.updateEmployee(
        id,
        data
    );
};


const deactivateEmployee = async (id) => {
    const existingEmployee =
        await employeeRepository.findEmployeeById(id);

    if (!existingEmployee) {
        throw new Error("Employee not found");
    }

    if (!existingEmployee.is_active) {
        throw new Error("Employee is already inactive");
    }

    return await employeeRepository.deactivateEmployee(id);
};


module.exports = {
    createEmployee,
    getAllEmployees,
    getEmployeeById,
    updateEmployee,
    deactivateEmployee
};