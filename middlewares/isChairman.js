import Member from "../models/Member.js";
import { isChairmanUser } from "./isStrictChairman.js";

const isChairman = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const member = req.user.member || (await Member.findOne({ user: req.user._id }));

    if (!isChairmanUser(req.user, member)) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized Access. Only Chairman can perform this action.",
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
