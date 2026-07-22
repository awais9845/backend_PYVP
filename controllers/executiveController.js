import { Application } from "../models/Application.js";

//  * Executive Dashboard

export const getDashboard = async (req, res) => {
  try {
    const assignedApplications = await Application.countDocuments({
      assignedTo: req.user._id,
    });

    const pendingApplications = await Application.countDocuments({
      assignedTo: req.user._id,
      applicationStatus: "Pending",
    });

    const reviewedApplications = await Application.countDocuments({
      assignedTo: req.user._id,
      applicationStatus: "Under Review",
    });

    return res.status(200).json({
      success: true,
      dashboard: {
        assignedApplications,
        pendingApplications,
        reviewedApplications,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//  * Get Assigned Applications
export const getAssignedApplications = async (req, res) => {
  try {
    const applications = await Application.find({
      assignedTo: req.user._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: applications.length,
      applications,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//  * Get Single Application

export const getSingleApplication = async (req, res) => {
  try {
    const application = await Application.findOne({
      _id: req.params.id,
      assignedTo: req.user._id,
    });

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
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//  * Update Application Status

export const updateApplicationStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatus = ["Pending", "Under Review", "Approved", "Rejected"];

    if (!allowedStatus.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status.",
      });
    }

    const application = await Application.findOne({
      _id: req.params.id,
      assignedTo: req.user._id,
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    application.applicationStatus = status;

    await application.save();

    return res.status(200).json({
      success: true,
      message: "Status updated successfully.",
      application,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//  * Add Review Remark

export const addRemark = async (req, res) => {
  try {
    const { remark } = req.body;

    const application = await Application.findOne({
      _id: req.params.id,
      assignedTo: req.user._id,
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found.",
      });
    }

    application.remarks = remark;

    await application.save();

    return res.status(200).json({
      success: true,
      message: "Remark added successfully.",
      application,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
