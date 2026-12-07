const express = require("express");

const controller =
    require("../controllers/materialIssuanceItemController");

const authenticate =
    require("../middleware/authMiddleware");

const authorizeRoles =
    require("../middleware/authorizeRole");

const validate =
    require("../middleware/validate");

const {
    createMaterialIssuanceItemSchema
} =
    require("../validators/materialIssuanceItemValidator");


const router = express.Router();


router.use(authenticate);


router.post(
    "/",
    authorizeRoles("Supervisor"),
    validate(
        createMaterialIssuanceItemSchema
    ),
    controller.createItem
);


router.get(
    "/",
    controller.getAllItems
);


router.get(
    "/request/:requestId",
    controller.getItemsByRequest
);


router.get(
    "/:id",
    controller.getItemById
);


router.delete(
    "/:id",
    authorizeRoles("Supervisor"),
    controller.deleteItem
);


module.exports = router;