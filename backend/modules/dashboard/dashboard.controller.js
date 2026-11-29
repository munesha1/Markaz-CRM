const dashboardModel = require("./dashboard.model");

const getDashboardSummary = async (req, res) => {
  try {
    const companyId = req.user.companyId;

    const summary = await dashboardModel.getDashboardSummary(companyId);

    res.status(200).json({
      message: "Dashboard summary fetched successfully",
      summary,
    });
  } catch (error) {
    console.error("GET DASHBOARD SUMMARY ERROR:", error);

    res.status(500).json({
      message: "Failed to get dashboard summary",
      error: error.message,
    });
  }
};

module.exports = {
  getDashboardSummary,
};