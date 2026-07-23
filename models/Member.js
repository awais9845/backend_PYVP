import mongoose from "mongoose";
import { User } from "./User.js";

const memberSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    membershipId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    fullName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    profileImage: {
      type: String,
      default: "",
    },

    designation: {
      type: String,
      enum: [
        "Member",
        "Executive Member",
        "Chairman",
        "Vice Chairman",
        "Secretary General",
        "Deputy Secretary General",
        "President",
        "Vice President",
        "Speaker Youth Assembly",
        "Youth Prime Minister",
        "MNA",
        "MPA",
        "Senator",
        "Director General (DG)",
        "Director Operations",
        "Director Administration",
        "Director Finance",
        "Director Media & Communications",
        "Director Public Relations (PR)",
        "Director Legal Affairs",
        "Director Information Technology (IT)",
        "Information Secretary",
        "Finance Secretary",
        "Joint Secretary",
      ],
      default: "Member",
    },

    executiveRole: {
      type: String,
      enum: [
        "Chairman",
        "Vice Chairman",
        "Secretary General",
        "Deputy Secretary General",
        "President",
        "Vice President",
        "Speaker Youth Assembly",
        "Youth Prime Minister",
        "MNA",
        "MPA",
        "Senator",
        "Director General (DG)",
        "Director Operations",
        "Director Administration",
        "Director Finance",
        "Director Media & Communications",
        "Director Public Relations (PR)",
        "Director Legal Affairs",
        "Director Information Technology (IT)",
        "Information Secretary",
        "Finance Secretary",
        "Joint Secretary",
      ],
      default: null,
    },

    appointmentDate: {
      type: Date,
      default: null,
    },

    appointedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },

    province: {
      type: String,
      trim: true,
    },

    district: {
      type: String,
      trim: true,
    },

    membershipType: {
      type: String,
      enum: ["General", "Executive", "Lifetime"],
      default: "General",
    },

    membershipStatus: {
      type: String,
      enum: ["Active", "Inactive", "Suspended", "Expired"],
      default: "Active",
    },

    joinedAt: {
      type: Date,
      default: Date.now,
    },

    expiryDate: {
      type: Date,
    },

    isVerified: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

const Member = mongoose.model("Member", memberSchema);

export default Member;
