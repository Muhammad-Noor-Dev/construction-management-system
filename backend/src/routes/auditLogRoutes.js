const express = require("express");

const controller =
    require("../controllers/auditLogController");

const authenticate =
    require("../middleware/authMiddleware");

const validate =
    require("../middleware/validate");

const {
    createAuditLogSchema
} =
    require("../validators/auditLogValidator");

const router = express.Router();

router.use(authenticate);

router.post(
    "/",
    validate(createAuditLogSchema),
    controller.createLog
);

router.get(
    "/",
    controller.getAllLogs
);

router.get(
    "/user/:userId",
    controller.getLogsByUser
);

router.get(
    "/table/:tableName",
    controller.getLogsByTable
);

router.get(
    "/:id",
    controller.getLogById
);

module.exports = router;