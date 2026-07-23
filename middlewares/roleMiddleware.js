import { isChairmanUser } from "./isStrictChairman.js";

const allowRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Please sign in to continue.",
      });
    }

    const member = req.user.member;
    const isChairman = isChairmanUser(req.user, member);
    const userRole = String(req.user.role || "").toLowerCase();

    // Chairman has full administrative authority across all roles & features
    const isAuthorized =
      isChairman ||
      userRole === "chairman" ||
      roles.some((r) => r.toLowerCase() === userRole || (r.toLowerCase() === "chairman" && isChairman)) ||
      (userRole === "superadmin" && (roles.includes("admin") || roles.includes("manager") || roles.includes("executive") || roles.includes("member"))) ||
      (userRole === "admin" && (roles.includes("manager") || roles.includes("executive") || roles.includes("member")));

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to access this page.",
      });
    }

    next();
  };
};

export default allowRoles;
