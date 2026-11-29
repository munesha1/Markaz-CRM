const userModel = require("./user.model");

// REGISTER USER
const registerUser = async (req, res) => {
  try {
    const {
      companyId,
      employeeId,
      name,
      email,
      password,
      role,
      status,
    } = req.body;

    const user = await userModel.registerUser(
      companyId,
      employeeId,
      name,
      email,
      password,
      role,
      status
    );

    res.status(201).json({
      message: "User registered successfully",
      user,
    });
  } catch (error) {
    console.error("REGISTER USER ERROR:", error);

    res.status(500).json({
      message: "Failed to register user",
      error: error.message,
    });
  }
};

// LOGIN USER
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const result = await userModel.loginUser(email, password);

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

    res.status(500).json({
      message: "Failed to login",
      error: error.message,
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
      error: error.message,
    });
  }
};
module.exports = {
  registerUser,
  loginUser,
  getUsers,
};