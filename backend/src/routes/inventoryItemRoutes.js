const express = require("express");

const controller =
    require("../controllers/inventoryItemController");

const validate =
    require("../middleware/validate");

const authenticate =
    require("../middleware/authMiddleware");

const {
    inventoryItemSchema
} = require("../validators/inventoryItemValidator");


const router = express.Router();


router.use(authenticate);


router.post(
    "/",
    validate(inventoryItemSchema),
    controller.createItem
);


router.get(
    "/",
    controller.getAllItems
);


router.get(
    "/:id",
    controller.getItemById
);


router.put(
    "/:id",
    validate(inventoryItemSchema),
    controller.updateItem
);


router.delete(
    "/:id",
    controller.deleteItem
);


module.exports = router;