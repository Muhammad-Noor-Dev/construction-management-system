const express = require("express");

const controller =
    require("../controllers/warehouseStockController");

const validate =
    require("../middleware/validate");

const authenticate =
    require("../middleware/authMiddleware");

const {
    warehouseStockSchema
} = require("../validators/warehouseStockValidator");


const router = express.Router();


router.use(authenticate);


router.post(
    "/",
    validate(warehouseStockSchema),
    controller.createStock
);


router.get(
    "/",
    controller.getAllStock
);


router.get(
    "/:id",
    controller.getStockById
);


router.put(
    "/:id",
    validate(warehouseStockSchema),
    controller.updateStock
);


router.delete(
    "/:id",
    controller.deleteStock
);


module.exports = router;