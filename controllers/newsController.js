import { News } from "../models/News.js";
import { User } from "../models/User.js";
import { uploadToCloudinary } from "../utils/cloudinaryUpload.js";
import { logActivity, createNotification } from "../utils/chairmanHelpers.js";
import { isChairmanUser } from "../middlewares/isStrictChairman.js";

// Create News

export const createNews = async (req, res) => {
  try {
    const {
      title,
      description,
      newsImage,
      publishedBy,
      publicationDate,
      author,
      category,
      tags,
      isPublished,
      status,
    } = req.body;

    const currentUser = req.user;
    const isChairman = isChairmanUser(currentUser, currentUser?.member);

    let publisher = currentUser;
    const targetPublisherId = publishedBy || currentUser._id;
    
    if (String(targetPublisherId) !== String(currentUser._id)) {
      const foundPublisher = await User.findById(targetPublisherId).populate("member");
      if (foundPublisher) {
        publisher = foundPublisher;
      }
    }

    const isPublisherChairman = isChairmanUser(publisher, publisher?.member);
    const publisherDesignation = publisher.member?.designation || publisher.member?.executiveRole || publisher.designation || "";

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
      isPublisherChairman ||
      allowedDesignations.some((d) => d.toLowerCase() === publisherDesignation.toLowerCase()) ||
      ["admin", "superadmin", "chairman"].includes(String(currentUser.role || "").toLowerCase()) ||
      ["admin", "superadmin", "chairman"].includes(String(publisher.role || "").toLowerCase());

    if (!isAuthorized) {
      return res.status(400).json({
        success: false,
        message: "Only authorized officials can publish news.",
      });
    }

    let uploadedImage = newsImage;
    if (newsImage) {
      const uploadRes = await uploadToCloudinary(newsImage, "pyvp/news");
      if (uploadRes && uploadRes.secure_url) {
        uploadedImage = uploadRes.secure_url;
      }
    }

    const news = await News.create({
      title,
      description,
      newsImage: uploadedImage,
      publishedBy,
      publicationDate,
      author,
      category,
      tags,
      isPublished,
      status: status || "Published",
      createdBy: req.user._id,
    });

    const populatedNews = await News.findById(news._id)
      .populate("publishedBy", "fullName designation profileImage")
      .populate("createdBy", "fullName designation");

    // Log Activity & Create Notification
    await logActivity(req.user._id, "NEWS_PUBLISH", `Published official news: "${title}"`, req.ip);
    await createNotification("Official News Published", `New press announcement "${title}" was published.`, "alert");

    return res.status(201).json({
      success: true,
      message: "News created successfully.",
      news: populatedNews,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get All News (Admin)

export const getAllNews = async (req, res) => {
  try {
    const news = await News.find()
      .populate("publishedBy", "fullName designation profileImage")
      .populate("createdBy", "fullName designation")
      .sort({ publicationDate: -1 });

    return res.status(200).json({
      success: true,
      total: news.length,
      news,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get Published News (Public)

export const getPublishedNews = async (req, res) => {
  try {
    const news = await News.find({ isPublished: true, status: "Published" })
      .populate("publishedBy", "fullName designation profileImage")
      .sort({ publicationDate: -1 });

    return res.status(200).json({
      success: true,
      total: news.length,
      news,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get Single News

export const getSingleNews = async (req, res) => {
  try {
    const news = await News.findById(req.params.id)
      .populate("publishedBy", "fullName designation profileImage")
      .populate("createdBy", "fullName designation");

    if (!news) {
      return res.status(404).json({
        success: false,
        message: "News not found.",
      });
    }

    return res.status(200).json({
      success: true,
      news,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Update News

export const updateNews = async (req, res) => {
  try {
    const news = await News.findById(req.params.id);

    if (!news) {
      return res.status(404).json({
        success: false,
        message: "News not found.",
      });
    }

    const updateData = { ...req.body };
    if (updateData.newsImage) {
      const uploadRes = await uploadToCloudinary(updateData.newsImage, "pyvp/news");
      if (uploadRes && uploadRes.secure_url) {
        updateData.newsImage = uploadRes.secure_url;
      }
    }

    Object.assign(news, updateData);

    await news.save();

    const updatedNews = await News.findById(news._id)
      .populate("publishedBy", "fullName designation profileImage")
      .populate("createdBy", "fullName designation");

    await logActivity(req.user._id, "NEWS_UPDATE", `Updated details for news item "${news.title}"`, req.ip);

    return res.status(200).json({
      success: true,
      message: "News updated successfully.",
      news: updatedNews,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Delete News

export const deleteNews = async (req, res) => {
  try {
    const news = await News.findById(req.params.id);

    if (!news) {
      return res.status(404).json({
        success: false,
        message: "News not found.",
      });
    }

    const title = news.title;
    await news.deleteOne();

    await logActivity(req.user._id, "NEWS_DELETE", `Deleted news release: "${title}"`, req.ip);

    return res.status(200).json({
      success: true,
      message: "News deleted successfully.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Publish News

export const publishNews = async (req, res) => {
  try {
    const news = await News.findById(req.params.id);

    if (!news) {
      return res.status(404).json({
        success: false,
        message: "News not found.",
      });
    }

    news.isPublished = true;
    news.status = "Published";

    await news.save();

    await logActivity(req.user._id, "NEWS_PUBLISH", `Published news: "${news.title}"`, req.ip);

    return res.status(200).json({
      success: true,
      message: "News published successfully.",
      news,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Unpublish News

export const unpublishNews = async (req, res) => {
  try {
    const news = await News.findById(req.params.id);

    if (!news) {
      return res.status(404).json({
        success: false,
        message: "News not found.",
      });
    }

    news.isPublished = false;

    await news.save();

    await logActivity(req.user._id, "NEWS_UNPUBLISH", `Unpublished news release: "${news.title}"`, req.ip);

    return res.status(200).json({
      success: true,
      message: "News unpublished successfully.",
      news,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
