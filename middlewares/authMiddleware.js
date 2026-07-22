import jwt from "jsonwebtoken";
import { User } from "../models/User.js";

const authenticateUser = async (req, res, next) => {
  try {
    // Get token from cookie or Authorization header
    let token = req.cookies.token;
    if (!token && req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }
    /*
    console.log(
      "🔒 authMiddleware - Token received:",
      token ? "Yes (present)" : "None",
    );
    */

    if (!token) {
      // console.log("🔒 authMiddleware - Missing token. Returning 401.");
      return res.status(401).json({
        success: false,
        message: "Please sign in to continue.",
      });
    }

    // Verify JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // console.log("Decoded JWT payload:", decoded);

    // Find user
    const foundUser = await User.findById(decoded.id)
      .select("-password")
      .populate("member");

    if (!foundUser) {
      /*
      console.log(
        "🔒 authMiddleware - User in token not found in MongoDB. Returning 401.",
      );
      */
      return res.status(401).json({
        success: false,
        message: "Your account could not be found.",
      });
    }

    /*
    console.log(
      `👤 authMiddleware - Successfully authenticated user: ${foundUser.fullName} (${foundUser._id})`,
    );
    */
    // Auto-correct isVerified status for approved members/executives
    if (!foundUser.isVerified && (
      foundUser.member ||
      ["member", "executive", "admin", "superAdmin", "chairman"].includes(foundUser.role)
    )) {
      foundUser.isVerified = true;
      await foundUser.save();
    }

    // Attach user to request
    req.user = foundUser;

    next();
  } catch (error) {
    console.error("❌ authMiddleware - Exception occurred:", error);
    return res.status(401).json({
      success: false,
      message: "Your session has expired. Please sign in again.",
    });
  }
};

export default authenticateUser;
