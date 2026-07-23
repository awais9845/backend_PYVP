import { Event } from "../models/Event.js";
import { User } from "../models/User.js";
import { uploadToCloudinary } from "../utils/cloudinaryUpload.js";
import { logActivity, createNotification } from "../utils/chairmanHelpers.js";
import { isChairmanUser } from "../middlewares/isStrictChairman.js";

// Create Event

export const createEvent = async (req, res) => {
  try {
    const {
      title,
      description,
      eventImage,
      announcedBy,
      announcementDate,
      eventDate,
      startTime,
      endTime,
      location,
      venue,
      mapsLocation,
      organizer,
      registrationDeadline,
      maxParticipants,
      category,
      status,
      isPublished,
    } = req.body;

    const currentUser = req.user;
    const isChairman = isChairmanUser(currentUser, currentUser?.member);

    let announcer = currentUser;
    const targetAnnouncerId = announcedBy || currentUser._id;

    if (String(targetAnnouncerId) !== String(currentUser._id)) {
      const foundAnnouncer = await User.findById(targetAnnouncerId).populate("member");
      if (foundAnnouncer) {
        announcer = foundAnnouncer;
      }
    }

    const isAnnouncerChairman = isChairmanUser(announcer, announcer?.member);
    const announcerDesignation = announcer.member?.designation || announcer.member?.executiveRole || announcer.designation || "";

    const allowedDesignations = [
      "Chairman",
      "Vice Chairman",
      "Secretary General",
      "Deputy Secretary General",
      "President",
      "Vice President",
    ];

    const isAuthorized =
      isChairman ||
      isAnnouncerChairman ||
      allowedDesignations.some((d) => d.toLowerCase() === announcerDesignation.toLowerCase()) ||
      ["admin", "superadmin", "chairman"].includes(String(currentUser.role || "").toLowerCase()) ||
      ["admin", "superadmin", "chairman"].includes(String(announcer.role || "").toLowerCase());

    if (!isAuthorized) {
      return res.status(400).json({
        success: false,
        message: "Only authorized officials can announce events.",
      });
    }

    let uploadedImage = eventImage;
    if (eventImage) {
      const uploadRes = await uploadToCloudinary(eventImage, "pyvp/events");
      if (uploadRes && uploadRes.secure_url) {
        uploadedImage = uploadRes.secure_url;
      }
    }

    const event = await Event.create({
      title,
      description,
      eventImage: uploadedImage,
      announcedBy,
      announcementDate,
      eventDate,
      startTime,
      endTime,
      location,
      venue,
      mapsLocation,
      organizer,
      registrationDeadline,
      maxParticipants,
      category,
      status,
      isPublished,
      createdBy: req.user._id,
    });

    const populatedEvent = await Event.findById(event._id)
      .populate("announcedBy", "fullName designation profileImage")
      .populate("createdBy", "fullName designation");

    // Log Activity & Notification
    await logActivity(req.user._id, "EVENT_CREATE", `Created event: "${title}"`, req.ip);
    await createNotification("New Event Scheduled", `New event "${title}" is scheduled.`, "event");

    return res.status(201).json({
      success: true,
      message: "Event created successfully.",
      event: populatedEvent,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get All Events

export const getAllEvents = async (req, res) => {
  try {
    const events = await Event.find()
      .populate("announcedBy", "fullName designation profileImage")
      .populate("createdBy", "fullName designation")
      .sort({ eventDate: 1 });

    return res.status(200).json({
      success: true,
      total: events.length,
      events,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get Single Event

export const getSingleEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate("announcedBy", "fullName designation profileImage")
      .populate("createdBy", "fullName designation");

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    return res.status(200).json({
      success: true,
      event,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Update Event

export const updateEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    const updateData = { ...req.body };
    if (updateData.eventImage) {
      const uploadRes = await uploadToCloudinary(updateData.eventImage, "pyvp/events");
      if (uploadRes && uploadRes.secure_url) {
        updateData.eventImage = uploadRes.secure_url;
      }
    }

    Object.assign(event, updateData);

    await event.save();

    const updatedEvent = await Event.findById(event._id)
      .populate("announcedBy", "fullName designation profileImage")
      .populate("createdBy", "fullName designation");

    await logActivity(req.user._id, "EVENT_UPDATE", `Updated event details for "${event.title}"`, req.ip);

    return res.status(200).json({
      success: true,
      message: "Event updated successfully.",
      event: updatedEvent,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Delete Event

export const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    const title = event.title;
    await event.deleteOne();

    await logActivity(req.user._id, "EVENT_DELETE", `Deleted event "${title}"`, req.ip);
    await createNotification("Event Cancelled", `The event "${title}" has been cancelled/removed.`, "event");

    return res.status(200).json({
      success: true,
      message: "Event deleted successfully.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Publish Event

export const publishEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    event.isPublished = true;

    await event.save();

    await logActivity(req.user._id, "EVENT_PUBLISH", `Published event: "${event.title}"`, req.ip);

    return res.status(200).json({
      success: true,
      message: "Event published successfully.",
      event,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Unpublish Event

export const unpublishEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    event.isPublished = false;

    await event.save();

    await logActivity(req.user._id, "EVENT_UNPUBLISH", `Unpublished event: "${event.title}"`, req.ip);

    return res.status(200).json({
      success: true,
      message: "Event unpublished successfully.",
      event,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

