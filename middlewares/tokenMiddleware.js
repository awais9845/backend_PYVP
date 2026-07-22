import jwt from "jsonwebtoken";
import { User } from "../models/User.js";

export const verifyToken = async (req, res, next) => {
  try {
    // Get token from cookie or Authorization header
    let token = req.cookies.token;
    if (!token && req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication token not found. Please login.",
      });
    }

    // Verify JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Find user
    const foundUser = await User.findById(decoded.id).select("-password").populate("member");

    if (!foundUser) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    // Auto-correct isVerified status for approved members/executives
    if (!foundUser.isVerified && (
      foundUser.member ||
      ["member", "executive", "admin", "superAdmin", "chairman"].includes(foundUser.role)
    )) {
      foundUser.isVerified = true;
      await foundUser.save();
    }

    // Save user in request
    req.user = foundUser;

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token.",
    });
  }
};
