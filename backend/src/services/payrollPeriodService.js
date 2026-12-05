const repository =
    require("../repositories/payrollPeriodRepository");

const allowedStatusTransitions = {
    "Draft": ["Draft", "Prepared"],
    "Prepared": ["Prepared", "Under Review", "Draft"],
    "Under Review": ["Under Review", "Approved", "Prepared"],
    "Approved": ["Approved", "Paid"],
    "Paid": ["Paid"]
};


const validateStatusTransition = (
    currentStatus,
    newStatus
) => {

    const allowed =
        allowedStatusTransitions[currentStatus];

    if (!allowed || !allowed.includes(newStatus)) {

        throw new Error(
            `Invalid payroll status transition from ${currentStatus} to ${newStatus}`
        );
    }
};
// Create
const createPayrollPeriod = async (data) => {

    const {
        year,
        month,
        status,
        preparedBy,
        approvedBy,
        rejectionReason
    } = data;

    if (status && status !== "Draft") {
        throw new Error("Payroll periods must be created as Draft. Use the payroll workflow to prepare and approve them.");
    }
    if (approvedBy !== null && approvedBy !== undefined) {
        throw new Error("Approval details can only be set through the Admin approval workflow.");
    }


    const duplicate =
        await repository.findDuplicatePeriod({
            year,
            month
        });


    if (duplicate) {

        throw new Error(
            "Payroll period already exists for this year and month"
        );
    }


    if (
        preparedBy !== null &&
        preparedBy !== undefined
    ) {

        const exists =
            await repository.userExists(
                preparedBy
            );


        if (!exists) {

            throw new Error(
                "Prepared by user not found"
            );
        }
    }


    if (
        approvedBy !== null &&
        approvedBy !== undefined
    ) {

        const exists =
            await repository.userExists(
                approvedBy
            );


        if (!exists) {

            throw new Error(
                "Approved by user not found"
            );
        }
    }


    return repository.createPayrollPeriod(data);
};


// Get all
const getAllPayrollPeriods = async () => {

    return repository.findAllPayrollPeriods();
};


// Get one
const getPayrollPeriodById = async (id) => {

    const period =
        await repository.findPayrollPeriodById(id);


    if (!period) {

        throw new Error(
            "Payroll period not found"
        );
    }


    return period;
};


// Update
const updatePayrollPeriod = async (id, data) => {

    const existing =
        await repository.findPayrollPeriodById(id);


    if (!existing) {

        throw new Error(
            "Payroll period not found"
        );
    }

    if (["Approved", "Paid"].includes(existing.status)) {
        throw new Error("Approved or paid payroll periods cannot be edited.");
    }
    if ((data.approvedBy !== null && data.approvedBy !== undefined) || (data.approvedAt !== null && data.approvedAt !== undefined)) {
        throw new Error("Approval details can only be set through the dedicated Admin approval workflow.");
    }
    if (["Approved", "Paid"].includes(data.status)) {
        throw new Error("Use the dedicated Admin approval and payment workflow to change payroll status.");
    }
    validateStatusTransition(existing.status, data.status);


    const {
        year,
        month,
        preparedBy,
        approvedBy
    } = data;


    const duplicate =
        await repository.findDuplicatePeriod({
            year,
            month,
            excludeId: Number(id)
        });


    if (duplicate) {

        throw new Error(
            "Payroll period already exists for this year and month"
        );
    }


    if (
        preparedBy !== null &&
        preparedBy !== undefined
    ) {

        const exists =
            await repository.userExists(
                preparedBy
            );


        if (!exists) {

            throw new Error(
                "Prepared by user not found"
            );
        }
    }


    if (
        approvedBy !== null &&
        approvedBy !== undefined
    ) {

        const exists =
            await repository.userExists(
                approvedBy
            );


        if (!exists) {

            throw new Error(
                "Approved by user not found"
            );
        }
    }


    return repository.updatePayrollPeriod(
        id,
        data
    );
};


// Delete
const deletePayrollPeriod = async (id) => {

    const existing =
        await repository.findPayrollPeriodById(id);


    if (!existing) {

        throw new Error(
            "Payroll period not found"
        );
    }


    if (existing.status !== "Draft") {
        throw new Error("Only Draft payroll periods can be cancelled. Prepared, approved, and paid payroll must be retained.");
    }

    return repository.deleteDraftPayrollPeriod(id);
};


module.exports = {
    createPayrollPeriod,
    getAllPayrollPeriods,
    getPayrollPeriodById,
    updatePayrollPeriod,
    deletePayrollPeriod
};