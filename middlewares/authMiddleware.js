import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import Member from "../models/Member.js";

const authenticateUser = async (req, res, next) => {
  try {
    // Get token from cookie or Authorization header
    let token = req.cookies.token;
    if (!token && req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Please sign in to continue.",
      });
    }

    // Verify JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Find user
    const foundUser = await User.findById(decoded.id)
      .select("-password")
      .populate("member");

    if (!foundUser) {
      return res.status(401).json({
        success: false,
        message: "Your account could not be found.",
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

    // Auto-correct Chairman designation on Member document if User role is chairman
    if (foundUser.role && String(foundUser.role).toLowerCase() === "chairman" && foundUser.member) {
      if (typeof foundUser.member === "object" && foundUser.member.designation !== "Chairman") {
        await Member.findByIdAndUpdate(foundUser.member._id, {
          designation: "Chairman",
          executiveRole: "Chairman",
        });
        foundUser.member.designation = "Chairman";
        foundUser.member.executiveRole = "Chairman";
      }
    }

    if (!foundUser.profilePic && foundUser.profileImage?.secure_url) {
      foundUser.profilePic = foundUser.profileImage.secure_url;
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
