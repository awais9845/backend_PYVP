import express from "express";
import {
  createApplication,
  getAllApplications,
  getSingleApplication,
  updateApplicationStatus,
  deleteApplication,
} from "../controllers/appController.js";
import authenticateUser from "../middlewares/authMiddleware.js";
import allowRoles from "../middlewares/roleMiddleware.js";

const router = express.Router();

router.post("/", createApplication);
router.get(
  "/",
  allowRoles("executive", "manager", "admin", "superAdmin"),
  getAllApplications,
);
router.get("/:id", getSingleApplication);

router.patch(
  "/:id",

  allowRoles("executive", "manager", "superAdmin"),
  updateApplicationStatus,
);
router.delete(
  "/:id",
  allowRoles("executive", "manager", "superAdmin"),
  deleteApplication,
);

export default router;
