import express from "express";
import {
  getPublicStats,
  verifyRecord,
} from "../controllers/publicController.js";

const router = express.Router();

// GET /api/public/stats
router.get("/stats", getPublicStats);

// GET /api/public/verify/:query
router.get("/verify/:query", verifyRecord);

export default router;
