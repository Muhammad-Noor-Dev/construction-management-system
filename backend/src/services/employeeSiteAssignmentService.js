const assignmentRepository =
    require("../repositories/employeeSiteAssignmentRepository");


// Create assignment
const createAssignment = async (data) => {

    const {
        employeeId,
        siteId,
        startDate,
        endDate,
        dailyRateOverride
    } = data;


    // Check employee
    const employeeExists =
        await assignmentRepository.employeeExists(
            employeeId
        );


    if (!employeeExists) {

        throw new Error(
            "Employee not found"
        );
    }


    // Check site
    const siteExists =
        await assignmentRepository.siteExists(
            siteId
        );


    if (!siteExists) {

        throw new Error(
            "Site not found"
        );
    }


    // Check duplicate
    const duplicate =
        await assignmentRepository.findDuplicateAssignment({
            employeeId,
            siteId,
            startDate
        });


    if (duplicate) {

        throw new Error(
            "This employee is already assigned to this site with the same start date"
        );
    }


    return await assignmentRepository.createAssignment({
        employeeId,
        siteId,
        startDate,
        endDate,
        dailyRateOverride
    });
};


// Get all
const getAllAssignments = async (user) => {
    const supervisorUserId = user?.role === 'Supervisor' ? Number(user.userId) : null;
    return assignmentRepository.findAllAssignments(supervisorUserId);
};


// Get one
const getAssignmentById = async (id, user) => {
    const supervisorUserId = user?.role === 'Supervisor' ? Number(user.userId) : null;
    const assignment = await assignmentRepository.findAssignmentById(id, supervisorUserId);


    if (!assignment) {

        throw new Error(
            "Assignment not found"
        );
    }


    return assignment;
};


// Update
const updateAssignment = async (id, data) => {

    const existingAssignment =
        await assignmentRepository.findAssignmentById(id);


    if (!existingAssignment) {

        throw new Error(
            "Assignment not found"
        );
    }


    const {
        employeeId,
        siteId,
        startDate,
        endDate,
        dailyRateOverride
    } = data;


    // Check employee
    const employeeExists =
        await assignmentRepository.employeeExists(
            employeeId
        );


    if (!employeeExists) {

        throw new Error(
            "Employee not found"
        );
    }


    // Check site
    const siteExists =
        await assignmentRepository.siteExists(
            siteId
        );


    if (!siteExists) {

        throw new Error(
            "Site not found"
        );
    }


    // Check duplicate
    const duplicate =
        await assignmentRepository.findDuplicateAssignment({
            employeeId,
            siteId,
            startDate,
            excludeId: Number(id)
        });


    if (duplicate) {

        throw new Error(
            "This employee is already assigned to this site with the same start date"
        );
    }


    return await assignmentRepository.updateAssignment(
        id,
        {
            employeeId,
            siteId,
            startDate,
            endDate,
            dailyRateOverride
        }
    );
};


// Delete
const updateDailyRateOverride = async (id, user, value) => {
    if (user?.role !== 'Supervisor') throw new Error('Only Supervisors can update site daily rates');
    const assignmentId = Number(id);
    const supervisorUserId = Number(user?.userId);
    if (!Number.isInteger(assignmentId) || assignmentId <= 0) throw new Error('Invalid assignment ID');
    if (!Number.isInteger(supervisorUserId) || supervisorUserId <= 0) throw new Error('Invalid Supervisor account');
    if (value !== null && (!Number.isFinite(Number(value)) || Number(value) <= 0)) throw new Error('Daily rate override must be zero or a positive amount');
    const updated = await assignmentRepository.updateDailyRateOverrideForSupervisor(assignmentId, supervisorUserId, value === null ? null : Number(value));
    if (!updated) throw new Error('Assignment not found, not assigned to your site, or employee is not paid on a Daily Rate basis');
    return updated;
};


const deleteAssignment = async (id) => {

    const existingAssignment =
        await assignmentRepository.findAssignmentById(id);


    if (!existingAssignment) {

        throw new Error(
            "Assignment not found"
        );
    }


    return await assignmentRepository.deleteAssignment(
        id
    );
};


module.exports = {
    createAssignment,
    getAllAssignments,
    getAssignmentById,
    updateAssignment,
    updateDailyRateOverride,
    deleteAssignment
};