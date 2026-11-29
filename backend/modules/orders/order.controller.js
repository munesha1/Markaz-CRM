const orderModel = require("./order.model");

// CREATE ORDER
const createOrder = async (req, res) => {
  try {
    const {
      customerId,
      orderDate,
      status,
      items,
    } = req.body;

    const companyId = req.user.companyId;

    const order = await orderModel.createOrder(
      companyId,
      customerId,
      orderDate,
      status,
      items
    );

    res.status(201).json({
      message: "Order created successfully",
      order,
    });
  } catch (error) {
    console.error("CREATE ORDER ERROR:", error);

    res.status(error.statusCode || 500).json({
      message: error.message || "Failed to create order",
    });
  }
};

// GET ALL ORDERS
const getOrders = async (req, res) => {
  try {
    const companyId = req.user.companyId;

    const orders = await orderModel.getOrders(companyId);

    res.status(200).json({
      orders,
    });
  } catch (error) {
    console.error("GET ORDERS ERROR:", error);

    res.status(500).json({
      message: "Failed to get orders",
      error: error.message,
    });
  }
};

// GET ORDER BY ID
const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;

    const order = await orderModel.getOrderById(
      id,
      companyId
    );

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    res.status(200).json({
      order,
    });
  } catch (error) {
    console.error("GET ORDER ERROR:", error);

    res.status(500).json({
      message: "Failed to get order",
      error: error.message,
    });
  }
};

// UPDATE ORDER
const updateOrder = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      customerId,
      orderDate,
      status,
      items,
    } = req.body;

    const companyId = req.user.companyId;

    const order = await orderModel.updateOrder(
      id,
      companyId,
      customerId,
      orderDate,
      status,
      items
    );

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    res.status(200).json({
      message: "Order updated successfully",
      order,
    });
  } catch (error) {
    console.error("UPDATE ORDER ERROR:", error);

    res.status(error.statusCode || 500).json({
      message: error.message || "Failed to update order",
    });
  }
};

// DELETE ORDER
const deleteOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;

    const order = await orderModel.deleteOrder(
      id,
      companyId
    );

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    res.status(200).json({
      message: "Order deleted successfully",
      order,
    });
  } catch (error) {
    console.error("DELETE ORDER ERROR:", error);

    res.status(500).json({
      message: "Failed to delete order",
      error: error.message,
    });
  }
};

module.exports = {
  createOrder,
  getOrders,
  getOrderById,
  updateOrder,
  deleteOrder,
};