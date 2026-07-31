import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { Application } from "../models/Application.js";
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
      phone,
      password,
      cnic,
      province,
      constituency,
      gender,
      dob,
      education,
      bio,
      profilePic,
      paymentReceipt,
      documentUrl,
    } = req.body;

    const finalPhone = phoneNumber || phone;

    // Check required fields
    if (!fullName || !email || !finalPhone || !password) {
      return res.status(400).json({
        success: false,
        message: "Full name, email, phone number, and password are required.",
      });
    }

    // Check existing user
    const existingUser = await User.findOne({
      $or: [{ email }, { phoneNumber: finalPhone }],
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email or phone number already exists.",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Upload files to Cloudinary if present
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

    let uploadedPaymentReceipt = { secure_url: "", public_id: "" };
    if (paymentReceipt) {
      try {
        const uploadResult = await uploadToCloudinary(
          paymentReceipt,
          "pyvp/receipts",
        );
        if (uploadResult) {
          uploadedPaymentReceipt = uploadResult;
        }
      } catch (uploadErr) {
        console.error("paymentReceipt upload failed in registration:", uploadErr);
      }
    }

    let uploadedDocumentUrl = { secure_url: "", public_id: "" };
    if (documentUrl) {
      try {
        const uploadResult = await uploadToCloudinary(
          documentUrl,
          "pyvp/cnic",
        );
        if (uploadResult) {
          uploadedDocumentUrl = uploadResult;
        }
      } catch (uploadErr) {
        console.error("documentUrl upload failed in registration:", uploadErr);
      }
    }

    // Create user
    console.log(
      "📝 authController - Attempting to write User to MongoDB Atlas...",
    );
    const newUser = await User.create({
      fullName,
      email,
      phoneNumber: finalPhone,
      password: hashedPassword,
      role: "user",
      cnic: cnic || "",
      province: province || "",
      constituency: constituency || "",
      gender: gender || "",
      dob: dob || "",
      education: education || "",
      bio: bio || "",
      profileImage: uploadedProfileImage,
      profilePic: uploadedProfileImage?.secure_url || (typeof profilePic === "string" ? profilePic : ""),
    });

    console.log(
      "📝 authController - User saved successfully in MongoDB Atlas:",
      newUser,
    );

    // Automatically create corresponding Application document for Chairman review
    let createdApplication = null;
    try {
      const fallbackReceiptUrl = uploadedPaymentReceipt?.secure_url || (typeof paymentReceipt === "string" ? paymentReceipt : "");
      createdApplication = await Application.create({
        user: newUser._id,
        fullName: newUser.fullName,
        email: newUser.email,
        cnic: cnic || `CNIC-${Date.now()}`,
        education: education || "N/A",
        address: `${constituency || ""}, ${province || ""}`.trim() || "N/A",
        receipt: fallbackReceiptUrl
          ? { secure_url: fallbackReceiptUrl, public_id: uploadedPaymentReceipt?.public_id || "receipt" }
          : { secure_url: "https://res.cloudinary.com/rgvvrye1/image/upload/v1784959506/pyvp/receipts/recj9aep6gfa5skfh5u1.png", public_id: "default_receipt" },
        cnicFront: uploadedDocumentUrl?.secure_url ? uploadedDocumentUrl : undefined,
        profileImage: uploadedProfileImage?.secure_url ? uploadedProfileImage : undefined,
        paymentReceipt: fallbackReceiptUrl,
        documentUrl: uploadedDocumentUrl?.secure_url || (typeof documentUrl === "string" ? documentUrl : ""),
        profilePic: uploadedProfileImage?.secure_url || (typeof profilePic === "string" ? profilePic : ""),
        applicationStatus: "Pending",
        role: "applicant",
      });

      newUser.application = createdApplication._id;
      await newUser.save();

      console.log(
        "📝 authController - Application document created successfully for Chairman review:",
        createdApplication._id,
      );
    } catch (appErr) {
      console.error("❌ authController - Application creation failed during user registration:", appErr);
    }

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
      application: createdApplication,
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

    if (!existingUser.profilePic && existingUser.profileImage?.secure_url) {
      existingUser.profilePic = existingUser.profileImage.secure_url;
    }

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
