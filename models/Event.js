import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    eventImage: {
      type: String,
      default: "",
    },
    announcedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    announcementDate: {
      type: Date,
      default: Date.now,
    },
    eventDate: {
      type: Date,
      required: true,
    },
    startTime: {
      type: String,
      default: "",
    },
    endTime: {
      type: String,
      default: "",
    },
    location: {
      type: String,
      required: true,
    },
    venue: {
      type: String,
      default: "",
    },
    mapsLocation: {
      type: String,
      default: "",
    },
    organizer: {
      type: String,
      default: "PYVP Secretariat",
    },
    registrationDeadline: {
      type: Date,
      default: null,
    },
    maxParticipants: {
      type: Number,
      default: 0, // 0 for unlimited
    },
    category: {
      type: String,
      default: "General",
    },
    status: {
      type: String,
      enum: ["Upcoming", "Ongoing", "Completed", "Cancelled"],
      default: "Upcoming",
    },
    isPublished: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Event = mongoose.model("Event", eventSchema);
export default Event;
