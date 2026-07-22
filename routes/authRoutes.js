import Router from "express";
import { register, login, logout } from "../controllers/authController.js";
import { updateProfile } from "../controllers/publicController.js";
import authenticateUser from "../middlewares/authMiddleware.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);

// Protected: get current authenticated user profile session
router.get("/me", authenticateUser, (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
});

router.put("/profile", authenticateUser, updateProfile);

export default router;
