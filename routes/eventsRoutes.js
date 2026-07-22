import express from "express";

import {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
  publishEvent,
  unpublishEvent,
} from "../controllers/eventController.js";
import allowRoles from "../middlewares/roleMiddleware.js";

const router = express.Router();

// Public Routes

// Get all published events
router.get("/", getAllEvents);

// Get single event
router.get("/:id", getSingleEvent);

// Admin Routes

// Get all events (Admin Dashboard)
router.get(
  "/admin/all",
  allowRoles("admin", "superAdmin", "executive"),
  getAllEvents,
);

// Create Event
router.post(
  "/",
  allowRoles("admin", "superAdmin", "executive"),
  createEvent,
);

// Update Event
router.put(
  "/:id",
  allowRoles("admin", "superAdmin", "executive"),
  updateEvent,
);

// Delete Event
router.delete(
  "/:id",
  allowRoles("admin", "superAdmin", "executive"),
  deleteEvent,
);

// Publish Event
router.patch(
  "/:id/publish",
  allowRoles("admin", "superAdmin", "executive"),
  publishEvent,
);

// Unpublish Event
router.patch(
  "/:id/unpublish",
  allowRoles("admin", "superAdmin", "executive"),
  unpublishEvent,
);

export default router;
