const express = require("express");

const controller =
    require("../controllers/systemSettingsController");

const authenticate =
    require("../middleware/authMiddleware");

const validate =
    require("../middleware/validate");

const {
    createSettingSchema,
    updateSettingSchema
} =
    require("../validators/systemSettingsValidator");

const router = express.Router();

router.use(authenticate);

router.post(
    "/",
    validate(createSettingSchema),
    controller.createSetting
);

router.get(
    "/",
    controller.getAllSettings
);

router.get(
    "/key/:settingKey",
    controller.getSettingByKey
);

router.get(
    "/:id",
    controller.getSettingById
);

router.put(
    "/key/:settingKey",
    validate(updateSettingSchema),
    controller.updateSetting
);

router.delete(
    "/key/:settingKey",
    controller.deleteSetting
);

module.exports = router;