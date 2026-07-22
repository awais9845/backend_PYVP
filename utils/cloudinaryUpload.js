import cloudinary from "../config/cloudinary.js";

/**
 * Uploads a base64 string to Cloudinary.
 * @param {string} base64Str - The base64 string (data URI) to upload.
 * @param {string} folder - The folder name in Cloudinary.
 * @returns {Promise<{secure_url: string, public_id: string}>}
 */
export const uploadToCloudinary = async (base64Str, folder = "pyvp") => {
  if (!base64Str) return null;

  try {
    // Cloudinary uploader supports data URIs (base64 strings) directly
    const res = await cloudinary.uploader.upload(base64Str, {
      folder,
      resource_type: "auto",
    });

    return {
      secure_url: res.secure_url,
      public_id: res.public_id,
    };
  } catch (error) {
    console.error("Cloudinary upload error:", error);
    if (process.env.NODE_ENV !== "production") {
      console.warn("⚠️ Falling back to mock image upload due to Cloudinary configuration/connection error.");
      return {
        secure_url: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
        public_id: `mock_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      };
    }
    throw new Error(`Cloudinary upload failed: ${error.message}`);
  }
};
