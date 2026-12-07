const express = require("express");

const clientController =
    require("../controllers/clientController");

const validate =
    require("../middleware/validate");

const authenticate =
    require("../middleware/authMiddleware");

const {
    createClientSchema,
    updateClientSchema
} = require("../validators/clientValidator");


const router = express.Router();


router.use(authenticate);


router.post(
    "/",
    validate(createClientSchema),
    clientController.createClient
);


router.get(
    "/",
    clientController.getAllClients
);


router.get(
    "/:id",
    clientController.getClientById
);


router.put(
    "/:id",
    validate(updateClientSchema),
    clientController.updateClient
);


router.delete(
    "/:id",
    clientController.deleteClient
);


module.exports = router;