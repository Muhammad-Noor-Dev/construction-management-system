const assignmentRepository =
    require("../repositories/employeeSiteAssignmentRepository");


const createAssignment = async (data) => {

    const {
        employeeId,
        siteId,
        startDate,
        endDate
    } = data;


    const employeeExists =
        await assignmentRepository.employeeExists(
            employeeId
        );


    if (!employeeExists) {

        throw new Error(
            "Employee not found"
        );
    }


    const siteExists =
        await assignmentRepository.siteExists(
            siteId
        );


    if (!siteExists) {

        throw new Error(
            "Site not found"
        );
    }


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
        endDate
    });
};


const getAllAssignments = async (user) => {
    const supervisorUserId = user?.role === 'Supervisor' ? Number(user.userId) : null;
    return assignmentRepository.findAllAssignments(supervisorUserId);
};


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
        endDate
    } = data;


    const employeeExists =
        await assignmentRepository.employeeExists(
            employeeId
        );


    if (!employeeExists) {

        throw new Error(
            "Employee not found"
        );
    }


    const siteExists =
        await assignmentRepository.siteExists(
            siteId
        );


    if (!siteExists) {

        throw new Error(
            "Site not found"
        );
    }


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
            endDate
        }
    );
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
    deleteAssignment
};