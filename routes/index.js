import Router from "express";

const router = Router();

import authRoutes      from "./authRoutes.js";
import createApp       from "./appRoutes.js";
import authenticateUser from "../middlewares/authMiddleware.js";
import allowRoles      from "../middlewares/roleMiddleware.js";
import executiveRoutes from "./executiveRoutes.js";
import events          from "./eventsRoutes.js";
import news            from "./newsRoutes.js";
import adminRoutes     from "./adminRoutes.js";
import memberRoutes    from "./memberRoutes.js";
import publicRoutes    from "./publicRoutes.js";
import executiveCabinetRoutes from "./executiveCabinetRoutes.js";
import announcementRoutes from "./announcementRoutes.js";
import chairmanRoutes from "./chairmanRoutes.js";
import { getAllEvents, getSingleEvent } from "../controllers/eventController.js";
import { getPublishedNews, getSingleNews } from "../controllers/newsController.js";

// ── Public (no auth required) ─────────────────────────────────────────────────
router.use("/auth",   authRoutes);
router.use("/public", publicRoutes);
router.use("/member", memberRoutes);          // GET / and GET /:id are public
router.use("/announcement", announcementRoutes); // GET / is public, POST/DELETE are Chairman only


// Public event/news reads (Home page, Executive Team, etc.)
router.get("/event",      getAllEvents);
router.get("/event/:id",  getSingleEvent);
router.get("/news",       getPublishedNews);
router.get("/news/:id",   getSingleNews);

// ── Authenticated ─────────────────────────────────────────────────────────────
router.use("/app",  authenticateUser, createApp);

router.use(
  "/executive",
  authenticateUser,
  allowRoles("executive"),
  executiveRoutes
);

router.use(
  "/executive-cabinet",
  authenticateUser,
  executiveCabinetRoutes
);

// Authenticated write/admin routes for events and news
router.use("/event", authenticateUser, events);
router.use("/news",  authenticateUser, news);

// ── Admin ─────────────────────────────────────────────────────────────────────
router.use("/admin", adminRoutes);
router.use("/chairman", chairmanRoutes);

export default router;
