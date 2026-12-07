const express = require("express");

const projectController =
    require("../controllers/projectController");

const validate =
    require("../middleware/validate");

const authenticate =
    require("../middleware/authMiddleware");

const {
    createProjectSchema,
    updateProjectSchema
} = require("../validators/projectValidator");


const router = express.Router();


router.use(authenticate);


router.post(
    "/",
    validate(createProjectSchema),
    projectController.createProject
);


router.get(
    "/",
    projectController.getAllProjects
);


router.get(
    "/:id",
    projectController.getProjectById
);


router.put(
    "/:id",
    validate(updateProjectSchema),
    projectController.updateProject
);


module.exports = router;