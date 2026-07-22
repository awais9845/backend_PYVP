import express from "express";

import {
  getDashboard,
  getAssignedApplications,
  getSingleApplication,
  updateApplicationStatus,
  addRemark,
} from "../controllers/executiveController.js";

const router = express.Router();

router.get("/dashboard", getDashboard);

router.get("/applications", getAssignedApplications);

router.get("/applications/:id", getSingleApplication);

router.put("/applications/:id/status", updateApplicationStatus);

router.put("/applications/:id/remark", addRemark);

export default router;
