import Member from "../models/Member.js";
import { User } from "../models/User.js";

// @desc    Assign Executive Role
// @route   POST /api/executive-cabinet
// @access  Private (Chairman only)
export const assignExecutiveRole = async (req, res) => {
  try {
    const { memberId, executiveRole, status } = req.body;

    if (!memberId || !executiveRole) {
      return res.status(400).json({
        success: false,
        message: "Member ID and Executive Role are required.",
      });
    }

    const member = await Member.findById(memberId);
    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Member not found.",
      });
    }

    // Constraint: One member can hold only one executive role at a time
    if (member.executiveRole) {
      return res.status(400).json({
        success: false,
        message: `This member is already appointed as ${member.executiveRole}. Reset their role before reassigning.`,
      });
    }

    // Constraint: Prevent duplicate unique executive appointments
    const UNIQUE_ROLES = [
      "Chairman",
      "Vice Chairman",
      "Secretary General",
      "Deputy Secretary General",
      "President",
      "Vice President",
      "Director General (DG)",
      "Information Secretary",
      "Finance Secretary"
    ];

    if (UNIQUE_ROLES.includes(executiveRole)) {
      const existingAssignment = await Member.findOne({
        executiveRole,
        status: "Active"
      });
      if (existingAssignment) {
        return res.status(400).json({
          success: false,
          message: `The position of ${executiveRole} is already occupied by ${existingAssignment.fullName}.`,
        });
      }
    }

    // Update member record
    member.executiveRole = executiveRole;
    member.designation = executiveRole;
    member.appointmentDate = new Date();
    member.appointedBy = req.user._id;
    member.status = status || "Active";
    member.membershipStatus = status || "Active";

    await member.save();

    // Update associated user role to 'executive'
    await User.findByIdAndUpdate(member.user, { role: "executive" });

    res.status(200).json({
      success: true,
      message: `Successfully appointed ${member.fullName} as ${executiveRole}.`,
      member,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Update Executive Role
// @route   PUT /api/executive-cabinet/:id
// @access  Private (Chairman only)
export const updateExecutiveRole = async (req, res) => {
  try {
    const { executiveRole, status } = req.body;
    const { id } = req.params;

    if (!executiveRole) {
      return res.status(400).json({
        success: false,
        message: "Executive Role is required.",
      });
    }

    const member = await Member.findById(id);
    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Executive cabinet member not found.",
      });
    }

    // Constraint: Prevent duplicate unique executive appointments on update
    const UNIQUE_ROLES = [
      "Chairman",
      "Vice Chairman",
      "Secretary General",
      "Deputy Secretary General",
      "President",
      "Vice President",
      "Director General (DG)",
      "Information Secretary",
      "Finance Secretary"
    ];

    if (executiveRole !== member.executiveRole && UNIQUE_ROLES.includes(executiveRole)) {
      const existingAssignment = await Member.findOne({
        executiveRole,
        status: "Active"
      });
      if (existingAssignment) {
        return res.status(400).json({
          success: false,
          message: `The position of ${executiveRole} is already occupied by ${existingAssignment.fullName}.`,
        });
      }
    }

    // Update member record
    member.executiveRole = executiveRole;
    member.designation = executiveRole;
    if (status) {
      member.status = status;
      member.membershipStatus = status;
    }

    await member.save();

    res.status(200).json({
      success: true,
      message: `Successfully updated executive cabinet assignment to ${executiveRole}.`,
      member,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Remove Executive Role
// @route   DELETE /api/executive-cabinet/:id
// @access  Private (Chairman only)
export const removeExecutiveRole = async (req, res) => {
  try {
    const { id } = req.params;

    const member = await Member.findById(id);
    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Executive cabinet member not found.",
      });
    }

    const prevRole = member.executiveRole;

    // Reset executive details
    member.executiveRole = null;
    member.designation = "Member";
    member.appointmentDate = null;
    member.appointedBy = null;
    member.status = "Inactive"; // Set Status to Inactive upon removal

    await member.save();

    // Reset associated user role to 'member'
    await User.findByIdAndUpdate(member.user, { role: "member" });

    res.status(200).json({
      success: true,
      message: `Successfully removed ${member.fullName} from ${prevRole} role.`,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get All Executive Members
// @route   GET /api/executive-cabinet
// @access  Private
export const getAllExecutiveMembers = async (req, res) => {
  try {
    // Find members that have an active/inactive executive role assigned
    const members = await Member.find({
      executiveRole: { $ne: null },
    })
      .populate("user", "fullName email role profileImage")
      .populate("appointedBy", "fullName email")
      .sort({ appointmentDate: -1 });

    res.status(200).json({
      success: true,
      count: members.length,
      members,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get Executive Member By ID
// @route   GET /api/executive-cabinet/:id
// @access  Private
export const getExecutiveMemberById = async (req, res) => {
  try {
    const { id } = req.params;

    const member = await Member.findOne({
      _id: id,
      executiveRole: { $ne: null },
    })
      .populate("user", "fullName email role profileImage")
      .populate("appointedBy", "fullName email");

    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Executive cabinet member not found.",
      });
    }

    res.status(200).json({
      success: true,
      member,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
