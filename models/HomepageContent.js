import mongoose from "mongoose";

const homepageContentSchema = new mongoose.Schema(
  {
    heroTitle: {
      type: String,
      default: "Empowering the Next Generation of Leaders",
    },
    heroSubtitle: {
      type: String,
      default: "Pakistan Youth Vision Parliament",
    },
    chairmanMessage: {
      type: String,
      default: "",
    },
    chairmanName: {
      type: String,
      default: "Hafiz Huzaifa Shah",
    },
    chairmanTitle: {
      type: String,
      default: "Founder & Chairman PYVP",
    },
    vision: {
      type: String,
      default: "",
    },
    mission: {
      type: String,
      default: "",
    },
    visionImage: {
      type: String,
      default: "",
    },
    missionImage: {
      type: String,
      default: "",
    },
    promotionalBannerText: {
      type: String,
      default: "",
    },
    promotionalBannerActive: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

export const HomepageContent = mongoose.model(
  "HomepageContent",
  homepageContentSchema,
);
export default HomepageContent;
