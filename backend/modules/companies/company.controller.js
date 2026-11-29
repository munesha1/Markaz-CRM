const companyModel = require("./company.model");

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
      error: error.message,
    });
  }
};
const deleteCompany = async (req, res) => {
  try {
    const { id } = req.params;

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

    res.status(500).json({
      message: "Failed to delete company",
      error: error.message,
    });
  }
};

module.exports = {
  createCompany,
  getCompanies,
  getCompanyById,
  updateCompany,
  deleteCompany,
};