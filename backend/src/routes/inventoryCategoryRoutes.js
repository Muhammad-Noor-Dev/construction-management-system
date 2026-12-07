const express = require("express");

const controller =
    require("../controllers/inventoryCategoryController");

const validate =
    require("../middleware/validate");

const authenticate =
    require("../middleware/authMiddleware");

const {
    inventoryCategorySchema
} = require("../validators/inventoryCategoryValidator");


const router = express.Router();


router.use(authenticate);


router.post(
    "/",
    validate(inventoryCategorySchema),
    controller.createCategory
);


router.get(
    "/",
    controller.getAllCategories
);


router.get(
    "/:id",
    controller.getCategoryById
);


router.put(
    "/:id",
    validate(inventoryCategorySchema),
    controller.updateCategory
);


router.delete(
    "/:id",
    controller.deleteCategory
);


module.exports = router;