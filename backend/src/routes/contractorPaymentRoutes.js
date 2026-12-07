const express = require("express");

const controller =
    require("../controllers/contractorPaymentController");

const validate =
    require("../middleware/validate");

const authenticate =
    require("../middleware/authMiddleware");

const {
    createContractorPaymentSchema,
    updateContractorPaymentSchema
} = require("../validators/contractorPaymentValidator");


const router = express.Router();


router.use(authenticate);


router.post(
    "/",
    validate(createContractorPaymentSchema),
    controller.createContractorPayment
);


router.get(
    "/",
    controller.getAllContractorPayments
);


router.get(
    "/:id",
    controller.getContractorPaymentById
);


router.put(
    "/:id",
    validate(updateContractorPaymentSchema),
    controller.updateContractorPayment
);


router.delete(
    "/:id",
    controller.deleteContractorPayment
);


module.exports = router;