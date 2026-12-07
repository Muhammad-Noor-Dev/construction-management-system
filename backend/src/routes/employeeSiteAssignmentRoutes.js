const express = require("express");


const assignmentController =
    require("../controllers/employeeSiteAssignmentController");


const validate =
    require("../middleware/validate");


const authenticate =
    require("../middleware/authMiddleware");

const authorizeRoles = require("../middleware/authorizeRole");


const {
    createAssignmentSchema,
    updateAssignmentSchema
} = require("../validators/employeeSiteAssignmentValidator");


const router = express.Router();


router.use(authenticate);


router.patch(
    "/:id/daily-rate",
    authorizeRoles("Supervisor"),
    assignmentController.updateDailyRateOverride
);


router.post(
    "/",
    validate(createAssignmentSchema),
    assignmentController.createAssignment
);


router.get(
    "/",
    assignmentController.getAllAssignments
);


router.get(
    "/:id",
    assignmentController.getAssignmentById
);


router.put(
    "/:id",
    validate(updateAssignmentSchema),
    assignmentController.updateAssignment
);


router.delete(
    "/:id",
    assignmentController.deleteAssignment
);


module.exports = router;