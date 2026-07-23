import Member from "../models/Member.js";

export const isChairmanUser = (user, member) => {
  if (!user) return false;
  const role = String(user.role || "").toLowerCase();
  const email = String(user.email || "").toLowerCase();
  const execPos = String(user.executivePosition || "").toLowerCase();
  const desig = member ? String(member.designation || "").toLowerCase() : "";
  const execRole = member ? String(member.executiveRole || "").toLowerCase() : "";

  return (
    role === "chairman" ||
    email === "chairman@pyvp.gov.pk" ||
    desig === "chairman" ||
    execRole === "chairman" ||
    execPos.includes("chairman")
  );
};

const isStrictChairman = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Please sign in to continue.",
      });
    }

    const member = req.user.member || (await Member.findOne({ user: req.user._id }));

    if (!isChairmanUser(req.user, member)) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized Access. Only Chairman can access this portal.",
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
