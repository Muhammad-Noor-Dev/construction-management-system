const service = require("../services/supervisorSiteAssignmentService");

const create = async (req, res) => {
    try {
        const data = await service.create({
            supervisorUserId: req.body.supervisorUserId,
            siteId: req.body.siteId,
            assignedBy: req.user.userId
        });
        return res.status(201).json({ success: true, message: "Supervisor assigned to site", data });
    } catch (error) {
        return res.status(400).json({ success: false, message: error.message });
    }
};

const findAll = async (req, res) => {
    try {
        const data = await service.findAll();
        return res.status(200).json({ success: true, count: data.length, data });
    } catch (error) {
        console.error("Get Supervisor site assignments error:", error.message);
        return res.status(500).json({ success: false, message: "Failed to retrieve Supervisor site assignments" });
    }
};

const remove = async (req, res) => {
    try {
        const data = await service.remove(req.params.id);
        return res.status(200).json({ success: true, message: "Supervisor site access removed", data });
    } catch (error) {
        const status = error.message === "Supervisor site assignment not found" ? 404 : 400;
        return res.status(status).json({ success: false, message: error.message });
    }
};

module.exports = { create, findAll, remove };
