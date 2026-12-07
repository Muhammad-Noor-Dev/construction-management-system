const express = require("express");

const controller =
    require("../controllers/siteMaterialRecordController");

const authenticate =
    require("../middleware/authMiddleware");

const validate =
    require("../middleware/validate");

const {
    createSiteMaterialRecordSchema,
    updateSiteMaterialRecordSchema
} =
    require("../validators/siteMaterialRecordValidator");

const router = express.Router();

router.use(authenticate);

router.post(
    "/",
    validate(createSiteMaterialRecordSchema),
    controller.createRecord
);

router.get(
    "/",
    controller.getAllRecords
);

router.get(
    "/site/:siteId",
    controller.getRecordsBySite
);

router.get(
    "/:id",
    controller.getRecordById
);

router.put(
    "/:id",
    validate(updateSiteMaterialRecordSchema),
    controller.updateRecord
);

router.delete(
    "/:id",
    controller.deleteRecord
);

module.exports = router;