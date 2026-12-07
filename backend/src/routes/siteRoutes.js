const express = require("express");

const siteController =
    require("../controllers/siteController");

const validate =
    require("../middleware/validate");

const authenticate =
    require("../middleware/authMiddleware");

const {
    createSiteSchema,
    updateSiteSchema
} = require("../validators/siteValidator");


const router = express.Router();


router.use(authenticate);


router.post(
    "/",
    validate(createSiteSchema),
    siteController.createSite
);


router.get(
    "/",
    siteController.getAllSites
);


router.get(
    "/:id",
    siteController.getSiteById
);


router.put(
    "/:id",
    validate(updateSiteSchema),
    siteController.updateSite
);


router.delete(
    "/:id",
    siteController.deleteSite
);


module.exports = router;