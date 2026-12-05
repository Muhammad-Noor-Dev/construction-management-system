const repository = require("../repositories/supervisorSiteAssignmentRepository");

const create = async ({ supervisorUserId, siteId, assignedBy }) => {
    const supervisorId = Number(supervisorUserId);
    const targetSiteId = Number(siteId);
    if (!Number.isInteger(supervisorId) || supervisorId <= 0) {
        throw new Error("Select a valid Supervisor account");
    }
    if (!Number.isInteger(targetSiteId) || targetSiteId <= 0) {
        throw new Error("Select a valid site");
    }
    if (!await repository.findSupervisor(supervisorId)) {
        throw new Error("Selected account must be an active Supervisor");
    }
    if (!await repository.siteExists(targetSiteId)) {
        throw new Error("Site not found");
    }
    if (await repository.findDuplicate(supervisorId, targetSiteId)) {
        throw new Error("This Supervisor is already assigned to this site");
    }
    return repository.create(supervisorId, targetSiteId, assignedBy);
};

const findAll = () => repository.findAll();

const remove = async (id) => {
    const recordId = Number(id);
    if (!Number.isInteger(recordId) || recordId <= 0) {
        throw new Error("Invalid Supervisor site assignment ID");
    }
    const removed = await repository.remove(recordId);
    if (!removed) throw new Error("Supervisor site assignment not found");
    return removed;
};

module.exports = { create, findAll, remove };
