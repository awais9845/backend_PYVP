import { Application } from "../models/Application.js";
import { uploadToCloudinary } from "../utils/cloudinaryUpload.js";
import { User } from "../models/User.js";

// Create Application
export const createApplication = async (req, res, next) => {
  try {
    console.log(
      "📝 appController - createApplication request received. req.body:",
      req.body,
    );
    const {
      user,
      fullName,
      email,
      cnic,
      education,
      address,
      receipt,
      cnicFront,
      cnicBack,
      profileImage,
    } = req.body;

    const existingApplication = await Application.findOne({
      $or: [{ email }, { cnic }, { user }],
    });

    if (existingApplication) {
      return res.status(409).json({
        success: false,
        message: "Application already exists.",
      });
    }

    // Identify incoming inputs (support direct fields or alternative names from frontend)
    const receiptData = receipt || req.body.paymentReceipt;
    const cnicFrontData = cnicFront || req.body.documentUrl;
    const cnicBackData = cnicBack;
    const profileImageData = profileImage || req.body.profilePic;

    // Helper function to resolve/upload image
    const resolveImage = async (data, folder) => {
      if (typeof data === "string" && data.startsWith("data:")) {
        // Upload to Cloudinary
        return await uploadToCloudinary(data, folder);
      }
      if (data && typeof data === "object" && data.secure_url) {
        if (
          typeof data.secure_url === "string" &&
          data.secure_url.startsWith("data:")
        ) {
          return await uploadToCloudinary(data.secure_url, folder);
        }
        return data;
      }
      // If it is just a URL or placeholder, map to schema format
      if (typeof data === "string" && data.length > 0) {
        return { secure_url: data, public_id: "raw_link" };
      }
      return null;
    };

    // Upload files to Cloudinary
    const uploadedReceipt = await resolveImage(receiptData, "pyvp/receipts");
    const uploadedCnicFront = await resolveImage(cnicFrontData, "pyvp/cnic");
    const uploadedCnicBack = await resolveImage(cnicBackData, "pyvp/cnic");
    const uploadedProfileImage = await resolveImage(
      profileImageData,
      "pyvp/profiles",
    );

    if (!uploadedReceipt) {
      return res.status(400).json({
        success: false,
        message: "Fee payment receipt is required.",
      });
    }

    console.log(
      "📝 appController - Attempting to write Application to MongoDB Atlas...",
    );
    const application = await Application.create({
      user,
      fullName,
      email,
      cnic,
      education,
      address,
      receipt: uploadedReceipt,
      cnicFront: uploadedCnicFront || undefined,
      cnicBack: uploadedCnicBack || undefined,
      profileImage: uploadedProfileImage || undefined,
      paymentReceipt: uploadedReceipt?.secure_url || "",
      documentUrl: uploadedCnicFront?.secure_url || "",
      profilePic: uploadedProfileImage?.secure_url || "",
      role: "applicant",
    });
    console.log(
      "📝 appController - Application saved successfully in MongoDB Atlas:",
      application,
    );

    // Update user's application reference and sync profile image/URL if present
    const userUpdate = { application: application._id };
    if (uploadedProfileImage) {
      userUpdate.profileImage = uploadedProfileImage;
      userUpdate.profilePic = uploadedProfileImage.secure_url || "";
    }
    await User.findByIdAndUpdate(user, userUpdate);

    return res.status(201).json({
      success: true,
      message: "Application submitted successfully",
      application,
      data: application,
    });
  } catch (error) {
    next(error);
  }
};

// Get All Applications
export const getAllApplications = async (req, res, next) => {
  try {
    const applications = await Application.find().populate(
      "user",
      "fullName email phoneNumber",
    );

    return res.status(200).json({
      success: true,
      count: applications.length,
      applications,
    });
  } catch (error) {
    next(error);
  }
};

// Get Single Application
export const getSingleApplication = async (req, res, next) => {
  try {
    const application = await Application.findById(req.params.id).populate(
      "user",
      "fullName email phoneNumber",
    );

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    return res.status(200).json({
      success: true,
      application,
    });
  } catch (error) {
    next(error);
  }
};

// Update Application Status
export const updateApplicationStatus = async (req, res, next) => {
  try {
    const { applicationStatus, remarks } = req.body;

    const application = await Application.findById(req.params.id);

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    application.applicationStatus = applicationStatus;
    application.remarks = remarks || "";

    await application.save();

    return res.status(200).json({
      success: true,
      message: "Application updated successfully.",
      application,
    });
  } catch (error) {
    next(error);
  }
};

// Delete Application
export const deleteApplication = async (req, res, next) => {
  try {
    const application = await Application.findById(req.params.id);

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    await application.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Application deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};
