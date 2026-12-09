const companyModel = require("./company.model");
const userModel = require("../users/user.model");

const registerCompany = async (req, res) => {
  try {
    const {
      companyName,
      companyEmail,
      adminName,
      adminEmail,
      password,
    } = req.body;

    const result = await companyModel.registerCompanyWithAdmin({
      companyName,
      companyEmail,
      adminName,
      adminEmail,
      password,
    });

    return res.status(201).json({
      message: "Company registered successfully",
      company: result.company,
      user: result.user,
    });
  } catch (error) {
    console.error("REGISTER COMPANY ERROR:", error);

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        message: error.message,
      });
    }

    if (error.code === "23505") {
      return res.status(409).json({
        message: "A company or user with this email already exists",
      });
    }

    return res.status(500).json({
      message: "Failed to register company",
    });
  }
};

const createCompany = async (req, res) => {
  try {
    const { name, email } = req.body;

    const company = await companyModel.createCompany(name, email);

    res.status(201).json({
      message: "Company created successfully",
      company,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to create company",
    });
  }
};

const getCompanies = async (req, res) => {
  try {
    const companies = await companyModel.getCompanies();

    res.status(200).json({
      companies,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to get companies",
    });
  }
};

const getCompanyById = async (req, res) => {
  try {
    const { id } = req.params;

    const company = await companyModel.getCompanyById(id);

    if (!company) {
      return res.status(404).json({
        message: "Company not found",
      });
    }

    res.status(200).json({
      company,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to get company",
    });
  }
};
const updateCompany = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email } = req.body;

    const company = await companyModel.updateCompany(id, name, email);

    if (!company) {
      return res.status(404).json({
        message: "Company not found",
      });
    }

    res.status(200).json({
      message: "Company updated successfully",
      company,
    });
  } catch (error) {
    console.error("UPDATE COMPANY ERROR:", error);

    res.status(500).json({
      message: "Failed to update company",
    });
  }
};
const deleteCompany = async (req, res) => {
  try {
    const { id } = req.params;

    if (Number(id) === Number(req.user.companyId)) {
      return res.status(400).json({
        message: "Cannot delete the active Super Admin platform company",
      });
    }

    const isSuperAdminCompany = await companyModel.hasSuperAdminUser(id);
    if (isSuperAdminCompany) {
      return res.status(400).json({
        message: "Cannot delete a company assigned to a Super Admin account",
      });
    }

    const company = await companyModel.deleteCompany(id);

    if (!company) {
      return res.status(404).json({
        message: "Company not found",
      });
    }

    res.status(200).json({
      message: "Company deleted successfully",
      company,
    });
  } catch (error) {
    console.error("DELETE COMPANY ERROR:", error);

    if (error.code === "23503") {
      return res.status(400).json({
        message: "Cannot delete company with existing dependent records",
      });
    }

    res.status(500).json({
      message: "Failed to delete company",
    });
  }
};

const createCompanyAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, password, status } = req.body;

    const company = await companyModel.getCompanyById(id);

    if (!company) {
      return res.status(404).json({
        message: "Company not found",
      });
    }

    const user = await userModel.registerUser(
      company.id,
      null,
      name.trim(),
      String(email || "").trim().toLowerCase(),
      password,
      "Admin",
      status || "Active"
    );

    return res.status(201).json({
      message: "Company admin created successfully",
      user,
    });
  } catch (error) {
    console.error("CREATE COMPANY ADMIN ERROR:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        message: "A user with this email already exists",
      });
    }

    return res.status(500).json({
      message: "Failed to create company admin",
    });
  }
};

module.exports = {
  registerCompany,
  createCompany,
  getCompanies,
  getCompanyById,
  updateCompany,
  deleteCompany,
  createCompanyAdmin,
};