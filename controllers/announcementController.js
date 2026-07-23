import { Announcement } from "../models/Announcement.js";
import { logActivity, createNotification } from "../utils/chairmanHelpers.js";
import { uploadToCloudinary } from "../utils/cloudinaryUpload.js";

// @desc    Get the latest active announcement
// @route   GET /api/announcement
// @access  Public
export const getAnnouncement = async (req, res, next) => {
  try {
    const announcement = await Announcement.findOne({ isActive: true, status: "Active" }).sort({ createdAt: -1 });
    
    return res.status(200).json({
      success: true,
      announcement: announcement || null,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create or update announcement (only one announcement can be active)
// @route   POST /api/announcement
// @access  Private (Chairman only)
export const createOrUpdateAnnouncement = async (req, res, next) => {
  try {
    const { title, description, imageUrl, priority, startDate, endDate, status } = req.body;

    if (!title || !description) {
      return res.status(400).json({
        success: false,
        message: "Title and description are required.",
      });
    }

    let uploadedImageUrl = imageUrl || "";
    if (imageUrl) {
      const uploadRes = await uploadToCloudinary(imageUrl, "pyvp/announcements");
      if (uploadRes && uploadRes.secure_url) {
        uploadedImageUrl = uploadRes.secure_url;
      }
    }

    // If setting active, deactivate all previous announcements
    if (status === "Active" || status === undefined) {
      await Announcement.updateMany({}, { isActive: false, status: "Inactive" });
    }

    // Create the new announcement
    const announcement = await Announcement.create({
      title,
      description,
      imageUrl: uploadedImageUrl,
      priority: priority || "Medium",
      startDate: startDate || new Date(),
      endDate: endDate || null,
      isActive: status === "Inactive" ? false : true,
      status: status || "Active",
    });

    await logActivity(req.user._id, "ANNOUNCEMENT_PUBLISH", `Published homepage announcement: "${title}"`, req.ip);
    await createNotification("New Announcement", `New notice published: "${title}"`, "alert");

    return res.status(201).json({
      success: true,
      message: "Announcement published successfully.",
      announcement,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete/Deactivate announcement
// @route   DELETE /api/announcement/:id
// @access  Private (Chairman only)
export const deleteAnnouncement = async (req, res, next) => {
  try {
    const { id } = req.params;

    const announcement = await Announcement.findById(id);
    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: "Announcement not found.",
      });
    }

    const title = announcement.title;
    await announcement.deleteOne();

    await logActivity(req.user._id, "ANNOUNCEMENT_DELETE", `Deleted homepage announcement: "${title}"`, req.ip);

    return res.status(200).json({
      success: true,
      message: "Announcement deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

