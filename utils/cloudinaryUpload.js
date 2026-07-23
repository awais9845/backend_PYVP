import cloudinary from "../config/cloudinary.js";
import https from "https";

let cachedTimeOffset = null;

const getServerTimeOffset = () => {
  return new Promise((resolve) => {
    if (cachedTimeOffset !== null) {
      return resolve(cachedTimeOffset);
    }
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    if (!cloudName) return resolve(0);

    const req = https.get(`https://api.cloudinary.com/v1_1/${cloudName}/ping`, (res) => {
      const serverDateStr = res.headers.date;
      if (serverDateStr) {
        const serverTime = new Date(serverDateStr).getTime();
        const localTime = Date.now();
        cachedTimeOffset = serverTime - localTime;
        resolve(cachedTimeOffset);
      } else {
        resolve(0);
      }
    });
    req.on("error", () => resolve(0));
    req.setTimeout(3000, () => {
      req.destroy();
      resolve(0);
    });
  });
};

/**
 * Uploads an image (base64 string, data URI, or URL) to Cloudinary.
 * @param {string|object} imageInput - Base64 data URI, Cloudinary object, or URL to upload.
 * @param {string} folder - The target folder name in Cloudinary.
 * @returns {Promise<{secure_url: string, public_id: string}|null>}
 */
export const uploadToCloudinary = async (imageInput, folder = "pyvp") => {
  if (!imageInput) return null;

  // Handle nested object inputs
  if (typeof imageInput === "object" && imageInput !== null) {
    if (imageInput.secure_url && typeof imageInput.secure_url === "string") {
      if (imageInput.secure_url.includes("res.cloudinary.com")) {
        return {
          secure_url: imageInput.secure_url,
          public_id: imageInput.public_id || "",
        };
      }
      imageInput = imageInput.secure_url;
    } else if (imageInput.url && typeof imageInput.url === "string") {
      imageInput = imageInput.url;
    }
  }

  // If already a valid Cloudinary URL, return as-is
  if (typeof imageInput === "string" && imageInput.includes("res.cloudinary.com")) {
    return {
      secure_url: imageInput,
      public_id: "",
    };
  }

  if (typeof imageInput !== "string" || !imageInput.trim()) {
    return null;
  }

  try {
    // Calculate server time offset to handle system clock skew
    const offset = await getServerTimeOffset();
    const timestamp = Math.floor((Date.now() + offset) / 1000);

    const res = await cloudinary.uploader.upload(imageInput, {
      folder,
      resource_type: "auto",
      timestamp,
    });

    return {
      secure_url: res.secure_url,
      public_id: res.public_id,
    };
  } catch (error) {
    console.error("❌ Cloudinary upload failed:", error.message || error);
    throw new Error(`Cloudinary Image Upload Failed: ${error.message || "Unable to upload image to Cloudinary."}`);
  }
};
