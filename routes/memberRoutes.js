import express from "express";
import {
  getAllMembers,
  getSingleMember,
  createMember,
  updateMember,
  deleteMember,
} from "../controllers/memberController.js";

import allowRoles from "../middlewares/roleMiddleware.js";
import authenticateUser from "../middlewares/authMiddleware.js";

const router = express.Router();

// Public Routes
router.get("/", getAllMembers);
router.get("/:id", getSingleMember);

// Admin Routes
router.post("/", authenticateUser, allowRoles("executive"), createMember);
router.put("/:id", authenticateUser, allowRoles("executive"), updateMember);
router.delete("/:id", authenticateUser, allowRoles("executive"), deleteMember);

export default router;
