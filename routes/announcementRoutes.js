import express from "express";
import {
  getAnnouncement,
  createOrUpdateAnnouncement,
  deleteAnnouncement,
} from "../controllers/announcementController.js";
import authenticateUser from "../middlewares/authMiddleware.js";
import isChairman from "../middlewares/isChairman.js";

const router = express.Router();

router.get("/", getAnnouncement);
router.post("/", authenticateUser, isChairman, createOrUpdateAnnouncement);
router.delete("/:id", authenticateUser, isChairman, deleteAnnouncement);

export default router;
