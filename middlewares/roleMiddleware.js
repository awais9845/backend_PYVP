const allowRoles = (...roles) => {
  return (req, res, next) => {
    const userRole = req.user?.role;
    const isAuthorized = roles.includes(userRole) ||
      (userRole === "chairman" && (roles.includes("executive") || roles.includes("manager") || roles.includes("member"))) ||
      (userRole === "superAdmin" && (roles.includes("admin") || roles.includes("manager") || roles.includes("executive") || roles.includes("member"))) ||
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
