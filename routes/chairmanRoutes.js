import express from "express";
import {
  getOverviewStats,
  getMembers,
  updateMemberStatus,
  removeMember,
  resetMemberPermissions,
  getApplications,
  updateApplicationStatus,
  getHomepageContent,
  updateHomepageContent,
  getActivityLogs,
  getNotifications,
  markNotificationsAsRead,
} from "../controllers/chairmanController.js";
import authenticateUser from "../middlewares/authMiddleware.js";
import isStrictChairman from "../middlewares/isStrictChairman.js";

const router = express.Router();

// Apply auth & strict Chairman gatekeeping to all routes
router.use(authenticateUser, isStrictChairman);

router.get("/stats", getOverviewStats);
router.get("/members", getMembers);
router.put("/members/:id/status", updateMemberStatus);
router.delete("/members/:id", removeMember);
router.put("/members/:id/permissions", resetMemberPermissions);
router.get("/applications", getApplications);
router.put("/applications/:id/status", updateApplicationStatus);
router.get("/homepage-content", getHomepageContent);
router.put("/homepage-content", updateHomepageContent);
router.get("/activity-logs", getActivityLogs);
router.get("/notifications", getNotifications);
router.put("/notifications/read", markNotificationsAsRead);

export default router;
