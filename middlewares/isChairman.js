import Member from "../models/Member.js";

const isChairman = async (req, res, next) => {
  try {
    // req.user is attached by authenticateUser/verifyToken
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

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
        message: "Only the Chairman can assign or remove executive roles.",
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

export default isChairman;
