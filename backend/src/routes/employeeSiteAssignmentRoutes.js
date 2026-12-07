const express = require("express");


const assignmentController =
    require("../controllers/employeeSiteAssignmentController");


const validate =
    require("../middleware/validate");


const authenticate =
    require("../middleware/authMiddleware");



const {
    createAssignmentSchema,
    updateAssignmentSchema
} = require("../validators/employeeSiteAssignmentValidator");


const router = express.Router();


router.use(authenticate);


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