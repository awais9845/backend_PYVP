import { User } from "../models/User.js";
import { Application } from "../models/Application.js";
import Member from "../models/Member.js";

//  * Dashboard

export const getDashboard = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();

    const totalApplications = await Application.countDocuments();

    const pendingApplications = await Application.countDocuments({
      applicationStatus: "Pending",
    });

    const approvedApplications = await Application.countDocuments({
      applicationStatus: "Approved",
    });

    const rejectedApplications = await Application.countDocuments({
      applicationStatus: "Rejected",
    });

    res.status(200).json({
      success: true,
      dashboard: {
        totalUsers,
        totalApplications,
        pendingApplications,
        approvedApplications,
        rejectedApplications,
      },
    });
  } catch (error) {
    console.error("Dashboard Error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//  * Get All Users

export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password").lean();

    res.status(200).json({
      success: true,
      totalUsers: users.length,
      users,
    });
  } catch (error) {
    console.error("Get Users Error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// * Get All Applications

export const getAllApplications = async (req, res) => {
  try {
    const applications = await Application.find()
      .populate("user", "fullName email role")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      totalApplications: applications.length,
      applications,
    });
  } catch (error) {
    console.error("Application Error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//  * Approve Application

export const approveApplication = async (req, res) => {
  try {
    const application = await Application.findById(req.params.id);

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    const prevStatus = application.applicationStatus;
    application.applicationStatus = "Approved";
    application.remarks = "Approved by Admin";

    await application.save();

    // If Approved, promote user to member role and generate Member card profile
    if (prevStatus !== "Approved") {
      const user = await User.findById(application.user);
      if (user) {
        user.role = "member";
        user.isVerified = true;
        if (application.profileImage) {
          user.profileImage = application.profileImage;
          user.profilePic = application.profileImage.secure_url || "";
        }
        
        let member = await Member.findOne({ user: user._id });
        if (!member) {
          const serial = Math.floor(1000 + Math.random() * 9000);
          const membershipId = `PYVP-${new Date().getFullYear()}-${serial}`;
          
          member = await Member.create({
            user: user._id,
            membershipId,
            fullName: application.fullName,
            email: application.email,
            profileImage: application.profileImage?.secure_url || "",
            province: application.address ? application.address.split(",").pop().trim() : "Punjab",
            isVerified: true,
            membershipType: "General",
            membershipStatus: "Active",
          });
        }
        user.member = member._id;
        await user.save();
      }
    }

    res.status(200).json({
      success: true,
      message: "Application approved successfully.",
      application,
    });
  } catch (error) {
    console.error("Approve Error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//  * Reject Application

export const rejectApplication = async (req, res) => {
  try {
    const { reason } = req.body;

    const application = await Application.findById(req.params.id);

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    application.applicationStatus = "Rejected";
    application.remarks = reason || "Rejected by Admin";

    await application.save();

    res.status(200).json({
      success: true,
      message: "Application rejected successfully.",
      application,
    });
  } catch (error) {
    console.error("Reject Error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//  * Assign Role

export const assignRole = async (req, res) => {
  try {
    const { role, portfolio } = req.body;

    const allowedRoles = [
      "user",
      "executive",
      "manager",
      "admin",
      "superAdmin",
      "chairman",
    ];

    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role.",
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    user.role = role;

    await user.save();

    // Sync with corresponding Member designation and executiveRole if a Member record exists
    const member = await Member.findOne({ user: user._id });
    if (member) {
      if (role === "executive" && portfolio) {
        member.designation = portfolio;
        const allowedExecutiveRoles = [
          "Chairman", "Vice Chairman", "Secretary General", "Deputy Secretary General",
          "President", "Vice President", "Director General (DG)", "Director Operations",
          "Director Administration", "Director Finance", "Director Media & Communications",
          "Director Public Relations (PR)", "Director Legal Affairs", "Director Information Technology (IT)",
          "Information Secretary", "Finance Secretary", "Joint Secretary"
        ];
        if (allowedExecutiveRoles.includes(portfolio)) {
          member.executiveRole = portfolio;
        } else {
          member.executiveRole = "Joint Secretary";
        }
        member.status = "Active";
      } else if (role === "chairman" || (role === "executive" && portfolio === "Chairman")) {
        member.designation = "Chairman";
        member.executiveRole = "Chairman";
        member.status = "Active";
      } else if (role === "member") {
        member.designation = "Member";
        member.executiveRole = null;
      }
      await member.save();
    }

    res.status(200).json({
      success: true,
      message: "User role updated successfully.",
      user,
    });
  } catch (error) {
    console.error("Assign Role Error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//  * Delete User

export const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    await user.deleteOne();

    res.status(200).json({
      success: true,
      message: "User deleted successfully.",
    });
  } catch (error) {
    console.error("Delete User Error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//  Statistics

export const getStatistics = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();

    const totalApplications = await Application.countDocuments();

    const approved = await Application.countDocuments({
      applicationStatus: "Approved",
    });

    const rejected = await Application.countDocuments({
      applicationStatus: "Rejected",
    });

    const pending = await Application.countDocuments({
      applicationStatus: "Pending",
    });

    res.status(200).json({
      success: true,
      statistics: {
        totalUsers,
        totalApplications,
        approved,
        rejected,
        pending,
      },
    });
  } catch (error) {
    console.error("Statistics Error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
