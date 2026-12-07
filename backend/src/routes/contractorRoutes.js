const express = require("express");

const controller =
    require("../controllers/contractorController");

const validate =
    require("../middleware/validate");

const authenticate =
    require("../middleware/authMiddleware");

const {
    createContractorSchema,
    updateContractorSchema
} = require("../validators/contractorValidator");


const router = express.Router();


router.use(authenticate);


router.post(
    "/",
    validate(createContractorSchema),
    controller.createContractor
);


router.get(
    "/",
    controller.getAllContractors
);


router.get(
    "/:id",
    controller.getContractorById
);


router.put(
    "/:id",
    validate(updateContractorSchema),
    controller.updateContractor
);


router.delete(
    "/:id",
    controller.deleteContractor
);


module.exports = router;