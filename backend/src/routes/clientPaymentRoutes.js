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


router.post(
    "/",
    validate(createClientPaymentSchema),
    controller.createClientPayment
);


router.get(
    "/",
    controller.getAllClientPayments
);


router.get(
    "/:id",
    controller.getClientPaymentById
);




module.exports = router;