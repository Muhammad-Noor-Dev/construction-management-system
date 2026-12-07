const express = require("express");

const employeeController = require("../controllers/employeeController");

const validate = require("../middleware/validate");
const authenticate = require("../middleware/authMiddleware");

const {
    createEmployeeSchema,
    updateEmployeeSchema
} = require("../validators/employeeValidator");

const router = express.Router();


router.use(authenticate);


router.post(
    "/",
    validate(createEmployeeSchema),
    employeeController.createEmployee
);


router.get(
    "/",
    employeeController.getAllEmployees
);


router.get(
    "/:id",
    employeeController.getEmployeeById
);


router.put(
    "/:id",
    validate(updateEmployeeSchema),
    employeeController.updateEmployee
);


router.patch(
    "/:id/deactivate",
    employeeController.deactivateEmployee
);

router.patch(
    "/:id/activate",
    employeeController.activateEmployee
);


module.exports = router;