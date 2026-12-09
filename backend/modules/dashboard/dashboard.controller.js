
const dashboardModel = require("./dashboard.model");

const getDashboardSummary = async (req, res) => {
  try {
    const isSuperAdmin = req.user.role === "Super Admin";
    const companyId = req.user.companyId;

    const summary = isSuperAdmin
      ? await dashboardModel.getPlatformDashboardSummary()
      : await dashboardModel.getDashboardSummary(companyId);

    res.status(200).json({
      message: "Dashboard summary fetched successfully",
      summary,
    });
  } catch (error) {
    console.error("GET DASHBOARD SUMMARY ERROR:", error);

    res.status(500).json({
      message: "Failed to get dashboard summary",
    });
  }
};

module.exports = {
  getDashboardSummary,
};
