import Member from "../models/Member.js";

const isStrictChairman = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Please sign in to continue.",
      });
    }

    // Allow superAdmin, admin, and chairman roles directly
    if (req.user.role === "superAdmin" || req.user.role === "admin" || req.user.role === "chairman") {
      return next();
    }

    const member = await Member.findOne({ user: req.user._id });
    
    const isUserChairman = member && (
      member.designation === "Chairman" || 
      member.executiveRole === "Chairman"
    );

    const isFallbackChairman = req.user.email === "chairman@pyvp.gov.pk";

    if (!isUserChairman && !isFallbackChairman) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to access this page.",
      });
    }

    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export default isStrictChairman;
