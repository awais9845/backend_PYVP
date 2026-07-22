import express from "express";

import {
  getDashboard,
  getAllUsers,
  getAllApplications,
  approveApplication,
  rejectApplication,
  assignRole,
  deleteUser,
  getStatistics,
} from "../controllers/adminController.js";

import { verifyToken } from "../middlewares/tokenMiddleware.js";
import allowRoles from "../middlewares/roleMiddleware.js";

const router = express.Router();

// GET Dashboard
router.get(
  "/dashboard",
  verifyToken,
  allowRoles("admin", "superAdmin"),
  getDashboard,
);

// GET Statistics
router.get(
  "/statistics",
  verifyToken,
  allowRoles("admin", "superAdmin"),
  getStatistics,
);

// GET All Users
router.get(
  "/users",
  verifyToken,
  allowRoles("admin", "superAdmin"),
  getAllUsers,
);

// Assign Role
router.patch(
  "/users/:id/role",
  verifyToken,
  allowRoles("superAdmin"),
  assignRole,
);

// Delete User
router.delete("/users/:id", verifyToken, allowRoles("superAdmin"), deleteUser);

// GET All Applications
router.get(
  "/applications",
  verifyToken,
  allowRoles("admin", "superAdmin"),
  getAllApplications,
);

// Approve Application
router.patch(
  "/applications/:id/approve",
  verifyToken,
  allowRoles("admin", "superAdmin"),
  approveApplication,
);

// Reject Application
router.patch(
  "/applications/:id/reject",
  verifyToken,
  allowRoles("admin", "superAdmin"),
  rejectApplication,
);

export default router;
