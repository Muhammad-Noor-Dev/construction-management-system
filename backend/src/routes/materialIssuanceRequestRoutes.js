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


// CREATE REQUEST
router.post(
    "/",
    authorizeRoles("Supervisor"),
    validate(
        createMaterialIssuanceRequestSchema
    ),
    controller.createRequest
);


// SUBMIT: Supervisor submits a completed Draft request after stock validation.
router.patch(
    "/:id/submit",
    authorizeRoles("Supervisor"),
    controller.submitRequest
);


// GET ALL
router.get(
    "/",
    controller.getAllRequests
);


// GET ONE
router.get(
    "/:id",
    controller.getRequestById
);


// APPROVE: only Admin and Store Manager may approve.
router.patch(
    "/:id/approve",
    authorizeRoles("Admin", "Store Manager"),
    controller.approveRequest
);


// REJECT: only Admin and Store Manager may reject.
router.patch(
    "/:id/reject",
    authorizeRoles("Admin", "Store Manager"),
    validate(
        rejectMaterialIssuanceRequestSchema
    ),
    controller.rejectRequest
);


module.exports = router;
