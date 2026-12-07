const express = require("express");

const controller =
    require("../controllers/warehouseController");

const validate =
    require("../middleware/validate");

const authenticate =
    require("../middleware/authMiddleware");

const {
    warehouseSchema
} = require("../validators/warehouseValidator");


const router = express.Router();


router.use(authenticate);


router.post(
    "/",
    validate(warehouseSchema),
    controller.createWarehouse
);


router.get(
    "/",
    controller.getAllWarehouses
);


router.get(
    "/:id",
    controller.getWarehouseById
);


router.put(
    "/:id",
    validate(warehouseSchema),
    controller.updateWarehouse
);


router.delete(
    "/:id",
    controller.deleteWarehouse
);


module.exports = router;