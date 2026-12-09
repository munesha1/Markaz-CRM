const userModel = require("./user.model");

const ALLOWED_REGISTER_ROLES = new Set(["Manager", "Employee"]);

// REGISTER USER (ADMIN ONLY - SCOPED TO ADMIN'S COMPANY)
const registerUser = async (req, res) => {
  try {
    const companyId = req.user.companyId;
    const {
      employeeId,
      name,
      email,
      password,
      role,
      status,
    } = req.body;

    const requestedRole = role ? String(role).trim() : "Employee";

    if (!ALLOWED_REGISTER_ROLES.has(requestedRole)) {
      return res.status(403).json({
        message: "Only Manager or Employee roles can be assigned via this endpoint",
      });
    }

    const user = await userModel.registerUser(
      companyId,
      employeeId ?? null,
      name.trim(),
      String(email || "").trim().toLowerCase(),
      password,
      requestedRole,
      status || "Active"
    );

    res.status(201).json({
      message: "User registered successfully",
      user,
    });
  } catch (error) {
    console.error("REGISTER USER ERROR:", error);

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        message: error.message,
      });
    }

    if (error.code === "23505") {
      return res.status(409).json({
        message: "A user with this email already exists",
      });
    }

    if (error.code === "23503") {
      return res.status(400).json({
        message: "Invalid company or employee reference",
      });
    }

    res.status(500).json({
      message: "Failed to register user",
    });
  }
};

// LOGIN USER
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email || "").trim().toLowerCase();

    const result = await userModel.loginUser(normalizedEmail, password);

    if (!result) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    res.status(200).json({
      message: "Login successful",
      token: result.token,
      user: result.user,
    });
  } catch (error) {
    console.error("LOGIN USER ERROR:", error);

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        message: error.message,
      });
    }

    res.status(500).json({
      message: "Failed to login",
    });
  }
};

// CHANGE PASSWORD - STRICTLY SCOPED TO AUTHENTICATED req.user.userId
const changePassword = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { currentPassword, newPassword } = req.body;

    await userModel.changePassword(userId, currentPassword, newPassword);

    return res.status(200).json({
      message: "Password changed successfully. Please log in again.",
    });
  } catch (error) {
    console.error("CHANGE PASSWORD ERROR:", error);

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        message: error.message,
      });
    }

    return res.status(500).json({
      message: "Failed to change password",
    });
  }
};

const getUsers = async (req, res) => {
  try {
    const companyId = req.user.companyId;

    const users = await userModel.getUsers(companyId);

    res.status(200).json({
      users,
    });
  } catch (error) {
    console.error("GET USERS ERROR:", error);

    res.status(500).json({
      message: "Failed to get users",
    });
  }
};
module.exports = {
  registerUser,
  loginUser,
  changePassword,
  getUsers,
};