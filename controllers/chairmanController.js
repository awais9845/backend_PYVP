import { User } from "../models/User.js";
import { Application } from "../models/Application.js";
import Member from "../models/Member.js";
import { Event } from "../models/Event.js";
import { Announcement } from "../models/Announcement.js";
import { ActivityLog } from "../models/ActivityLog.js";
import { Notification } from "../models/Notification.js";
import { HomepageContent } from "../models/HomepageContent.js";
import { logActivity, createNotification } from "../utils/chairmanHelpers.js";
import { uploadToCloudinary } from "../utils/cloudinaryUpload.js";

// @desc    Get Chairman Dashboard Statistics
// @route   GET /api/chairman/stats
// @access  Private (Chairman only)
export const getOverviewStats = async (req, res, next) => {
  try {
    const [
      totalMembers,
      totalApplications,
      pendingApplications,
      approvedApplications,
      rejectedApplications,
      totalExecutives,
      upcomingEvents,
      recentAnnouncements,
      recentActivities
    ] = await Promise.all([
      Member.countDocuments(),
      Application.countDocuments(),
      Application.countDocuments({ applicationStatus: "Pending" }),
      Application.countDocuments({ applicationStatus: "Approved" }),
      Application.countDocuments({ applicationStatus: "Rejected" }),
      Member.countDocuments({ executiveRole: { $ne: null } }),
      Event.find({ eventDate: { $gte: new Date() } })
        .sort({ eventDate: 1 })
        .limit(5)
        .lean(),
      Announcement.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      ActivityLog.find()
        .populate("user", "fullName email")
        .sort({ createdAt: -1 })
        .limit(10)
        .lean()
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalMembers,
        totalApplications,
        pendingApplications,
        approvedApplications,
        rejectedApplications,
        totalExecutives,
      },
      upcomingEvents,
      recentAnnouncements,
      recentActivities,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get All Registered Members with Filtering & Search
// @route   GET /api/chairman/members
// @access  Private (Chairman only)
export const getMembers = async (req, res, next) => {
  try {
    const { search, status, limit = 50, page = 1 } = req.query;
    let query = {};

    if (status) {
      query.membershipStatus = status;
    }

    if (search) {
      const regex = new RegExp(search, "i");
      query.$or = [
        { fullName: regex },
        { email: regex },
        { membershipId: regex },
      ];
    }

    const [members, total] = await Promise.all([
      Member.find(query)
        .populate("user", "fullName email role isVerified")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit))
        .lean(),
      Member.countDocuments(query)
    ]);

    return res.status(200).json({
      success: true,
      members,
      total,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Member Status (Activate / Suspend)
// @route   PUT /api/chairman/members/:id/status
// @access  Private (Chairman only)
export const updateMemberStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const { id } = req.params;

    if (!["Active", "Suspended", "Inactive"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status state.",
      });
    }

    const member = await Member.findById(id);
    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Member not found.",
      });
    }

    const oldStatus = member.membershipStatus;
    member.membershipStatus = status;
    member.status = status === "Active" ? "Active" : "Inactive";

    const syncUser = status === "Suspended"
      ? User.findByIdAndUpdate(member.user, { isVerified: false })
      : User.findByIdAndUpdate(member.user, { isVerified: true });

    await Promise.all([
      member.save(),
      syncUser
    ]);

    // Log Activity & Create Notification
    await logActivity(
      req.user._id,
      "MEMBER_STATUS_UPDATE",
      `Changed status of member ${member.fullName} (${member.membershipId}) from ${oldStatus} to ${status}`,
      req.ip
    );

    await createNotification(
      "Member Status Updated",
      `Member status of ${member.fullName} has been set to ${status}.`,
      "member"
    );

    return res.status(200).json({
      success: true,
      message: `Member status updated to ${status} successfully.`,
      member,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove Member
// @route   DELETE /api/chairman/members/:id
// @access  Private (Chairman only)
export const removeMember = async (req, res, next) => {
  try {
    const { id } = req.params;

    const member = await Member.findById(id);
    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Member not found.",
      });
    }

    const name = member.fullName;
    const memId = member.membershipId;

    // Reset user association
    await User.findByIdAndUpdate(member.user, { role: "user", member: null });
    await member.deleteOne();

    await logActivity(
      req.user._id,
      "MEMBER_REMOVAL",
      `Removed member record for ${name} (${memId})`,
      req.ip
    );

    await createNotification(
      "Member Removed",
      `Member registry for ${name} was permanently removed.`,
      "member"
    );

    return res.status(200).json({
      success: true,
      message: "Member record removed successfully.",
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reset Member Permissions / custom settings
// @route   PUT /api/chairman/members/:id/permissions
// @access  Private (Chairman only)
export const resetMemberPermissions = async (req, res, next) => {
  try {
    const { id } = req.params;

    const member = await Member.findById(id);
    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Member not found.",
      });
    }

    member.membershipType = "General";
    member.designation = "Member";
    member.executiveRole = null;
    await member.save();

    await User.findByIdAndUpdate(member.user, { role: "member" });

    await logActivity(
      req.user._id,
      "MEMBER_PERMISSIONS_RESET",
      `Reset permissions for ${member.fullName} to standard general member`,
      req.ip
    );

    return res.status(200).json({
      success: true,
      message: "Member permissions successfully reset to standard general member.",
      member,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get All Applications with Search, Pagination, Filters
// @route   GET /api/chairman/applications
// @access  Private (Chairman only)
export const getApplications = async (req, res, next) => {
  try {
    const { search, status, page = 1, limit = 10 } = req.query;
    let query = {};

    if (status) {
      query.applicationStatus = status;
    }

    if (search) {
      const regex = new RegExp(search, "i");
      query.$or = [
        { fullName: regex },
        { email: regex },
        { cnic: regex },
      ];
    }

    const [applications, total] = await Promise.all([
      Application.find(query)
        .populate("user", "fullName email role")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit))
        .lean(),
      Application.countDocuments(query)
    ]);

    return res.status(200).json({
      success: true,
      applications,
      total,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Application Decision Status With Remarks
// @route   PUT /api/chairman/applications/:id/status
// @access  Private (Chairman only)
export const updateApplicationStatus = async (req, res, next) => {
  try {
    const { status, remarks } = req.body;
    const { id } = req.params;

    if (!["Pending", "Under Review", "Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application status state.",
      });
    }

    const application = await Application.findById(id);
    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application dossier not found.",
      });
    }

    const prevStatus = application.applicationStatus;
    application.applicationStatus = status;
    application.remarks = remarks || "";
    await application.save();

    // If Approved, promote user to member role and generate Member card profile
    if (status === "Approved" && prevStatus !== "Approved") {
      // Set User verified & update role
      const user = await User.findById(application.user);
      if (user) {
        user.role = "member";
        user.isVerified = true;
        if (application.profileImage) {
          user.profileImage = application.profileImage;
          user.profilePic = application.profileImage.secure_url || "";
        }
        
        // Check if member already exists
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

    // Log action & notification
    await logActivity(
      req.user._id,
      "APPLICATION_DECISION",
      `Reviewed application for ${application.fullName} and set status to ${status}. Remarks: "${remarks || "N/A"}"`,
      req.ip
    );

    await createNotification(
      "Application Decision Rendered",
      `Application for ${application.fullName} has been marked as ${status}.`,
      "application"
    );

    return res.status(200).json({
      success: true,
      message: `Application marked as ${status} successfully.`,
      application,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Homepage dynamic content
// @route   GET /api/chairman/homepage-content
// @access  Private (Chairman only)
export const getHomepageContent = async (req, res, next) => {
  try {
    let content = await HomepageContent.findOne().lean();
    if (!content) {
      content = await HomepageContent.create({
        heroTitle: "Empowering the Next Generation of Leaders",
        heroSubtitle: "Pakistan Youth Vision Parliament",
        chairmanMessage: "Welcome to our parliamentary platform.",
      });
    }

    return res.status(200).json({
      success: true,
      content,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Homepage dynamic content
// @route   PUT /api/chairman/homepage-content
// @access  Private (Chairman only)
export const updateHomepageContent = async (req, res, next) => {
  try {
    const {
      heroTitle,
      heroSubtitle,
      chairmanMessage,
      chairmanName,
      chairmanTitle,
      vision,
      mission,
      visionImage,
      missionImage,
      promotionalBannerText,
      promotionalBannerActive,
    } = req.body;

    let content = await HomepageContent.findOne();
    if (!content) {
      content = new HomepageContent();
    }

    if (heroTitle !== undefined) content.heroTitle = heroTitle;
    if (heroSubtitle !== undefined) content.heroSubtitle = heroSubtitle;
    if (chairmanMessage !== undefined) content.chairmanMessage = chairmanMessage;
    if (chairmanName !== undefined) content.chairmanName = chairmanName;
    if (chairmanTitle !== undefined) content.chairmanTitle = chairmanTitle;
    if (vision !== undefined) content.vision = vision;
    if (mission !== undefined) content.mission = mission;
    if (visionImage !== undefined) {
      if (visionImage) {
        const uploadRes = await uploadToCloudinary(visionImage, "pyvp/content");
        content.visionImage = uploadRes?.secure_url || visionImage;
      } else {
        content.visionImage = "";
      }
    }
    if (missionImage !== undefined) {
      if (missionImage) {
        const uploadRes = await uploadToCloudinary(missionImage, "pyvp/content");
        content.missionImage = uploadRes?.secure_url || missionImage;
      } else {
        content.missionImage = "";
      }
    }
    if (promotionalBannerText !== undefined) content.promotionalBannerText = promotionalBannerText;
    if (promotionalBannerActive !== undefined) content.promotionalBannerActive = promotionalBannerActive;

    await content.save();

    await logActivity(
      req.user._id,
      "HOMEPAGE_CONTENT_UPDATE",
      "Modified dynamic homepage hero, message, vision, or mission content",
      req.ip
    );

    return res.status(200).json({
      success: true,
      message: "Homepage content updated successfully.",
      content,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Activity Logs
// @route   GET /api/chairman/activity-logs
// @access  Private (Chairman only)
export const getActivityLogs = async (req, res, next) => {
  try {
    const logs = await ActivityLog.find()
      .populate("user", "fullName email role")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return res.status(200).json({
      success: true,
      logs,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get System Notifications
// @route   GET /api/chairman/notifications
// @access  Private (Chairman only)
export const getNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find()
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return res.status(200).json({
      success: true,
      notifications,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark All System Notifications as Read
// @route   PUT /api/chairman/notifications/read
// @access  Private (Chairman only)
export const markNotificationsAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany({ isRead: false }, { isRead: true });

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read.",
    });
  } catch (error) {
    next(error);
  }
};
