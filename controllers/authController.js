import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import Member from "../models/Member.js";
import { uploadToCloudinary } from "../utils/cloudinaryUpload.js";

export const register = async (req, res, next) => {
  try {
    console.log(
      "📝 authController - Register request received. req.body:",
      req.body,
    );
    const {
      fullName,
      email,
      phoneNumber,
      password,
      cnic,
      province,
      constituency,
      gender,
      dob,
      education,
      bio,
      profilePic,
    } = req.body;

    // Check required fields
    if (!fullName || !email || !phoneNumber || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required.",
      });
    }

    // Check existing user
    const existingUser = await User.findOne({
      $or: [{ email }, { phoneNumber }],
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email or phone number already exists.",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Upload profile image if present
    let uploadedProfileImage = { secure_url: "", public_id: "" };
    if (profilePic) {
      try {
        const uploadResult = await uploadToCloudinary(
          profilePic,
          "pyvp/profiles",
        );
        if (uploadResult) {
          uploadedProfileImage = uploadResult;
        }
      } catch (uploadErr) {
        console.error("profilePic upload failed in registration:", uploadErr);
      }
    }

    // Create user
    console.log(
      "📝 authController - Attempting to write User to MongoDB Atlas...",
    );
    const newUser = await User.create({
      fullName,
      email,
      phoneNumber,
      password: hashedPassword,
      role: "user",
      profileImage: uploadedProfileImage,
      profilePic: uploadedProfileImage?.secure_url || "",
    });
    console.log(
      "📝 authController - User saved successfully in MongoDB Atlas:",
      newUser,
    );

    // Generate JWT
    const accessToken = jwt.sign(
      {
        id: newUser._id,
        role: newUser.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      },
    );

    // Store token in HTTP-only cookie
    res.cookie("token", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 24 * 60 * 60 * 1000, // 1 day
    });

    res.status(201).json({
      success: true,
      message: "User registered successfully.",
      accessToken,
      User: newUser,
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    // console.log(
    //   "📝 authController - Login request received for email:",
    //   req.body.email,
    // );
    const { email, password } = req.body;

    // Check required fields
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    // Find user and include password
    const existingUser = await User.findOne({ email })
      .select("+password")
      .populate("member");

    // console.log(
    //   "📝 authController - User search result from MongoDB Atlas:",
    //   existingUser ? "Found" : "Not Found",
    // );

    // Check if user exists
    if (!existingUser) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Compare password
    const isPasswordMatched = await bcrypt.compare(
      password,
      existingUser.password,
    );

    if (!isPasswordMatched) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Auto-sync Chairman designation on Member document if User role is chairman
    if (existingUser.role && String(existingUser.role).toLowerCase() === "chairman" && existingUser.member) {
      if (typeof existingUser.member === "object" && existingUser.member.designation !== "Chairman") {
        await Member.findByIdAndUpdate(existingUser.member._id, {
          designation: "Chairman",
          executiveRole: "Chairman",
        });
        existingUser.member.designation = "Chairman";
        existingUser.member.executiveRole = "Chairman";
      }
    }

    // Generate Access Token
    const accessToken = jwt.sign(
      {
        id: existingUser._id,
        role: existingUser.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      },
    );

    // Store token in HTTP-only cookie
    res.cookie("token", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 24 * 60 * 60 * 1000, // 1 day
    });

    res.status(200).json({
      success: true,
      message: "Login successful.",
      accessToken,
      User: existingUser,
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    res.clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    });

    return res.status(200).json({
      success: true,
      message: "Logged out successfully.",
    });
  } catch (error) {
    next(error);
  }
};
