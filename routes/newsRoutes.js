import express from "express";

import {
  createNews,
  getAllNews,
  getPublishedNews,
  getSingleNews,
  updateNews,
  deleteNews,
  publishNews,
  unpublishNews,
} from "../controllers/newsController.js";
import allowRoles from "../middlewares/roleMiddleware.js";

const router = express.Router();

// Admin Routes

// Get all news (Admin Dashboard)
router.get(
  "/admin/all",
  allowRoles("admin", "superAdmin", "executive"),
  getAllNews,
);

// Create News
router.post(
  "/",
  allowRoles("admin", "superAdmin", "executive"),
  createNews,
);

// Update News
router.put(
  "/:id",
  allowRoles("admin", "superAdmin", "executive"),
  updateNews,
);

// Delete News
router.delete(
  "/:id",
  allowRoles("admin", "superAdmin", "executive"),
  deleteNews,
);

// Publish News
router.patch(
  "/:id/publish",
  allowRoles("admin", "superAdmin", "executive"),
  publishNews,
);

// Unpublish News
router.patch(
  "/:id/unpublish",
  allowRoles("admin", "superAdmin", "executive"),
  unpublishNews,
);

// Public Routes

// Get all published news
router.get("/", getPublishedNews);

// Get single news
router.get("/:id", getSingleNews);

export default router;
