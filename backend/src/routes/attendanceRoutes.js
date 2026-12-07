const express = require("express");


const attendanceController =
    require("../controllers/attendanceController");


const validate =
    require("../middleware/validate");


const authenticate =
    require("../middleware/authMiddleware");


const {
    createAttendanceSchema,
    updateAttendanceSchema
} = require("../validators/attendanceValidator");


const router = express.Router();


router.use(authenticate);


router.post(
    "/",
    validate(createAttendanceSchema),
    attendanceController.createAttendance
);


router.get(
    "/",
    attendanceController.getAllAttendance
);


router.get(
    "/:id",
    attendanceController.getAttendanceById
);


router.put(
    "/:id",
    validate(updateAttendanceSchema),
    attendanceController.updateAttendance
);


router.delete(
    "/:id",
    attendanceController.deleteAttendance
);


module.exports = router;