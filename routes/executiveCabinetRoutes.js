import express from "express";
import {
  assignExecutiveRole,
  updateExecutiveRole,
  removeExecutiveRole,
  getAllExecutiveMembers,
  getExecutiveMemberById,
} from "../controllers/executiveCabinetController.js";
import isChairman from "../middlewares/isChairman.js";

const router = express.Router();

// Writes are restricted to Chairman, reads are accessible to authenticated users
router.post("/", isChairman, assignExecutiveRole);
router.put("/:id", isChairman, updateExecutiveRole);
router.delete("/:id", isChairman, removeExecutiveRole);
router.get("/", getAllExecutiveMembers);
router.get("/:id", getExecutiveMemberById);

export default router;
