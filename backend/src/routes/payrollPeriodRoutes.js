const express = require("express");

const controller =
    require("../controllers/payrollPeriodController");

const validate =
    require("../middleware/validate");

const authenticate =
    require("../middleware/authMiddleware");

const authorizeRoles =
    require("../middleware/authorizeRole");

const {
    createPayrollPeriodSchema,
    updatePayrollPeriodSchema
} = require("../validators/payrollPeriodValidator");


const router = express.Router();


router.use(authenticate);


// CREATE
router.post(
    "/",
    authorizeRoles("Admin", "Accounts"),
    validate(createPayrollPeriodSchema),
    controller.createPayrollPeriod
);


// GET ALL
router.get(
    "/",
    controller.getAllPayrollPeriods
);


// GET ONE
router.get(
    "/:id",
    controller.getPayrollPeriodById
);


// UPDATE
router.put(
    "/:id",
    authorizeRoles("Admin"),
    validate(updatePayrollPeriodSchema),
    controller.updatePayrollPeriod
);


// DELETE
router.delete(
    "/:id",
    authorizeRoles("Admin", "Accounts"),
    controller.deletePayrollPeriod
);


module.exports = router;