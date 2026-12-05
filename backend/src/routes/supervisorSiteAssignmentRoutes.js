const express = require("express");
const authenticate = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/authorizeRole");
const controller = require("../controllers/supervisorSiteAssignmentController");

const router = express.Router();
router.use(authenticate, authorizeRoles("Admin"));
router.get("/", controller.findAll);
router.post("/", controller.create);
router.delete("/:id", controller.remove);

module.exports = router;
