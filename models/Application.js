import mongoose from "mongoose";
import { User } from "./User.js";

const applicationSchema = new mongoose.Schema(
  {
    // Link to the registered user
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Personal Information
    fullName: {
      type: String,
      required: [true, "Full name is required."],
      trim: true,
      minlength: 3,
      maxlength: 100,
    },

    email: {
      type: String,
      required: [true, "Email is required."],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email address."],
    },

    cnic: {
      type: String,
      required: [true, "CNIC is required."],
      unique: true,
      trim: true,
    },

    // Education
    education: {
      type: String,
      required: [true, "Education is required."],
      trim: true,
    },

    // Address
    address: {
      type: String,
      required: [true, "Address is required."],
      trim: true,
    },

    // Payment Receipt (Cloudinary)
    receipt: {
      secure_url: {
        type: String,
        required: true,
      },
      public_id: {
        type: String,
        required: true,
      },
    },

    // CNIC Front
    cnicFront: {
      secure_url: String,
      public_id: String,
    },

    // CNIC Back
    cnicBack: {
      secure_url: String,
      public_id: String,
    },

    // Profile Picture
    profileImage: {
      secure_url: String,
      public_id: String,
    },

    paymentReceipt: {
      type: String,
      default: "",
    },

    documentUrl: {
      type: String,
      default: "",
    },

    profilePic: {
      type: String,
      default: "",
    },

    // Application Status
    applicationStatus: {
      type: String,
      enum: ["Pending", "Under Review", "Approved", "Rejected"],
      default: "Pending",
    },

    role: {
      type: String,
      default: "applicant",
    },

    // Admin Remarks
    remarks: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

// Indexes
applicationSchema.index({ user: 1 });
applicationSchema.index({ email: 1 });
applicationSchema.index({ applicationStatus: 1 });

export const Application = mongoose.model("Application", applicationSchema);
