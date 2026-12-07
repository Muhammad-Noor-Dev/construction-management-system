const express = require("express");

const controller =
    require("../controllers/contractorRatingController");

const validate =
    require("../middleware/validate");

const authenticate =
    require("../middleware/authMiddleware");

const {
    createContractorRatingSchema,
    updateContractorRatingSchema
} = require("../validators/contractorRatingValidator");


const router = express.Router();


router.use(authenticate);


router.post(
    "/",
    validate(createContractorRatingSchema),
    controller.createContractorRating
);


router.get(
    "/",
    controller.getAllContractorRatings
);


router.get(
    "/:id",
    controller.getContractorRatingById
);


router.put(
    "/:id",
    validate(updateContractorRatingSchema),
    controller.updateContractorRating
);


router.delete(
    "/:id",
    controller.deleteContractorRating
);


module.exports = router;