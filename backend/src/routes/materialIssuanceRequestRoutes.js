const express = require("express");

const controller =
    require("../controllers/materialIssuanceRequestController");

const authenticate =
    require("../middleware/authMiddleware");

const authorizeRoles =
    require("../middleware/authorizeRole");

const validate =
    require("../middleware/validate");

const {
    createMaterialIssuanceRequestSchema,
    rejectMaterialIssuanceRequestSchema
} =
    require("../validators/materialIssuanceRequestValidator");


const router = express.Router();


router.use(authenticate);


router.post(
    "/",
    authorizeRoles("Supervisor"),
    validate(
        createMaterialIssuanceRequestSchema
    ),
    controller.createRequest
);


router.patch(
    "/:id/submit",
    authorizeRoles("Supervisor"),
    controller.submitRequest
);


router.get(
    "/",
    controller.getAllRequests
);


router.get(
    "/:id",
    controller.getRequestById
);


router.patch(
    "/:id/approve",
    authorizeRoles("Admin", "Store Manager"),
    controller.approveRequest
);


router.patch(
    "/:id/reject",
    authorizeRoles("Admin", "Store Manager"),
    validate(
        rejectMaterialIssuanceRequestSchema
    ),
    controller.rejectRequest
);


module.exports = router;
