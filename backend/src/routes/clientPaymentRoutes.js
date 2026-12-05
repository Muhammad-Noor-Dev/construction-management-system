const express = require("express");

const controller =
    require("../controllers/clientPaymentController");

const validate =
    require("../middleware/validate");

const authenticate =
    require("../middleware/authMiddleware");

const {
    createClientPaymentSchema
} = require("../validators/clientPaymentValidator");


const router = express.Router();


router.use(authenticate);


// CREATE
router.post(
    "/",
    validate(createClientPaymentSchema),
    controller.createClientPayment
);


// GET ALL
router.get(
    "/",
    controller.getAllClientPayments
);


// GET ONE
router.get(
    "/:id",
    controller.getClientPaymentById
);


// Client payment records are immutable after creation.
// No PUT or DELETE endpoints are intentionally exposed.


module.exports = router;