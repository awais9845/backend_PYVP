import mongoose from "mongoose";
import { User } from "../models/User.js";
import { Application } from "../models/Application.js";
import Member from "../models/Member.js";
import { uploadToCloudinary } from "../utils/cloudinaryUpload.js";


// ── GET /api/public/stats ─────────────────────────────────────────────────────
export const getPublicStats = async (req, res) => {
  try {
    const totalApplicants   = await Application.countDocuments();
    const approvedMembers   = await Member.countDocuments({ membershipStatus: "Active" });
    const pendingReviews    = await Application.countDocuments({ applicationStatus: "Pending" });
    const rejectedApps      = await Application.countDocuments({ applicationStatus: "Rejected" });
    const executivesCount   = await User.countDocuments({ role: "executive" });

    // Province breakdown from Member collection
    const membersByProvince = await Member.aggregate([
      { $group: { _id: "$province", count: { $sum: 1 } } },
    ]);
    const provincesStats = {};
    membersByProvince.forEach(({ _id, count }) => {
      if (_id) provincesStats[_id] = count;
    });

    return res.status(200).json({
      success: true,
      totalApplicants,
      approvedMembers,
      pendingReviews,
      rejectedApplications: rejectedApps,
      executivesCount,
      provincesStats,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ── GET /api/public/verify/:query ─────────────────────────────────────────────
// Accepts: membershipId, CNIC-based query, or certificateNumber (stored in Member)
export const verifyRecord = async (req, res) => {
  try {
    const raw  = req.params.query?.trim();
    if (!raw) {
      return res.status(400).json({ success: false, message: "Query is required." });
    }

    const term = raw.toUpperCase();

    // 1. Search Member collection by membershipId, email (case-insensitive) or certificateNumber
    const member = await Member.findOne({
      $or: [
        { membershipId: { $regex: new RegExp(`^${term}$`, "i") } },
        { membershipId: term },
        { email: { $regex: new RegExp(`^${term}$`, "i") } },
      ],
    }).populate("user", "fullName email role profileImage isVerified").lean();

    if (member) {
      // Find corresponding application to get CNIC and applied date
      const app = await Application.findOne({ user: member.user?._id || member.user }).lean();

      return res.status(200).json({
        success:  true,
        verified: true,
        member: {
          id:              member._id,
          fullName:        member.fullName,
          membershipId:    member.membershipId,
          email:           member.email,
          designation:     member.designation,
          province:        member.province,
          district:        member.district,
          membershipType:  member.membershipType,
          membershipStatus: member.membershipStatus,
          joinedAt:        member.joinedAt,
          expiryDate:      member.expiryDate,
          isVerified:      member.isVerified,
          profileImage:    member.profileImage || member.user?.profileImage?.secure_url || null,
          role:            member.user?.role || "member",
          status:          "approved",
          cnic:            app?.cnic || "",
          appliedAt:       app?.createdAt || member.joinedAt,
        },
      });
    }

    // 2. If not found in Member collection, search in Application collection
    let appQuery = {
      $or: [
        { email: { $regex: new RegExp(`^${term}$`, "i") } },
        { email: raw.toLowerCase() },
        { cnic: term },
        { cnic: raw },
      ]
    };

    if (mongoose.Types.ObjectId.isValid(raw)) {
      appQuery.$or.push({ _id: raw });
      appQuery.$or.push({ user: raw });
    }

    const app = await Application.findOne(appQuery).lean();

    if (!app) {
      return res.status(404).json({
        success:  false,
        verified: false,
        message:  "No verified record or pending application matches this credential.",
      });
    }

    // Map application status to lowercase
    let mappedStatus = "pending";
    if (app.applicationStatus === "Approved") mappedStatus = "approved";
    if (app.applicationStatus === "Rejected") mappedStatus = "rejected";

    return res.status(200).json({
      success:  true,
      verified: true,
      member: {
        id:              app._id,
        fullName:        app.fullName,
        membershipId:    "",
        email:           app.email,
        designation:     "Applicant",
        province:        app.address ? app.address.split(',').pop().trim() : "",
        district:        "",
        membershipType:  "General",
        membershipStatus: "Inactive",
        joinedAt:        app.createdAt,
        expiryDate:      null,
        isVerified:      false,
        profileImage:    app.profileImage?.secure_url || null,
        role:            "applicant",
        status:          mappedStatus,
        cnic:            app.cnic,
        appliedAt:       app.createdAt,
      },
    });

  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ── PUT /api/auth/profile  ────────────────────────────────────────────────────
// Update logged-in user's own profile fields

export const updateProfile = async (req, res) => {
  try {
    const userId = req.user._id;
    const { phoneNumber, profileImage } = req.body;

    const updateFields = {};
    
    // Manually handle unique phone check to avoid Mongoose unique validation index issues on findByIdAndUpdate
    if (phoneNumber !== undefined && phoneNumber !== req.user.phoneNumber) {
      if (phoneNumber) {
        const existingPhoneUser = await User.findOne({ phoneNumber, _id: { $ne: userId } });
        if (existingPhoneUser) {
          return res.status(400).json({
            success: false,
            message: "Phone number is already registered by another account.",
          });
        }
        updateFields.phoneNumber = phoneNumber;
      }
    }

    if (profileImage !== undefined) {
      if (typeof profileImage === "string" && profileImage.startsWith("data:")) {
        const uploaded = await uploadToCloudinary(profileImage, "pyvp/profiles");
        updateFields.profileImage = uploaded;
        updateFields.profilePic = uploaded?.secure_url || "";
      } else if (profileImage && typeof profileImage === "object" && profileImage.secure_url) {
        if (
          typeof profileImage.secure_url === "string" &&
          profileImage.secure_url.startsWith("data:")
        ) {
          const uploaded = await uploadToCloudinary(profileImage.secure_url, "pyvp/profiles");
          updateFields.profileImage = uploaded;
          updateFields.profilePic = uploaded?.secure_url || "";
        } else if (profileImage.secure_url !== req.user.profileImage?.secure_url) {
          updateFields.profileImage = profileImage;
          updateFields.profilePic = profileImage.secure_url;
        }
      } else if (typeof profileImage === "string") {
        if (profileImage !== req.user.profileImage?.secure_url) {
          updateFields.profileImage = { secure_url: profileImage, public_id: "raw_link" };
          updateFields.profilePic = profileImage;
        }
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $set: updateFields },
      { new: true, runValidators: true }
    ).select("-password").populate("member");

    if (!updatedUser) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    // Sync profile picture to associated Member record if it exists
    if (updateFields.profilePic) {
      await Member.findOneAndUpdate(
        { user: userId },
        { profileImage: updateFields.profilePic }
      );
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user:    updatedUser,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
