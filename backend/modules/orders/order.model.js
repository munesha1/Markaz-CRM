const pool = require("../../config/database");

// CREATE ORDER
const createOrder = async (
  companyId,
  customerId,
  orderDate,
  status,
  items
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // CHECK CUSTOMER BELONGS TO SAME COMPANY
    const customerResult = await client.query(
      `SELECT id
       FROM customers
       WHERE id = $1
         AND company_id = $2`,
      [customerId, companyId]
    );

    if (customerResult.rows.length === 0) {
      const error = new Error(
        "Customer does not belong to this company"
      );
      error.statusCode = 400;
      throw error;
    }

    // CHECK ALL PRODUCTS BELONG TO SAME COMPANY
    for (const item of items) {
      const productResult = await client.query(
        `SELECT id
         FROM products
         WHERE id = $1
           AND company_id = $2`,
        [item.productId, companyId]
      );

      if (productResult.rows.length === 0) {
        const error = new Error(
          `Product ${item.productId} does not belong to this company`
        );
        error.statusCode = 400;
        throw error;
      }
    }

    // CALCULATE TOTAL
    let totalAmount = 0;

    for (const item of items) {
      totalAmount +=
        Number(item.quantity) * Number(item.unitPrice);
    }

    // CREATE ORDER
    const orderResult = await client.query(
      `INSERT INTO orders
      (
        company_id,
        customer_id,
        order_date,
        status,
        total_amount
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *`,
      [
        companyId,
        customerId,
        orderDate,
        status,
        totalAmount,
      ]
    );

    const order = orderResult.rows[0];

    // CREATE ORDER ITEMS
    for (const item of items) {
      await client.query(
        `INSERT INTO order_items
        (
          order_id,
          product_id,
          quantity,
          unit_price
        )
        VALUES ($1, $2, $3, $4)`,
        [
          order.id,
          item.productId,
          item.quantity,
          item.unitPrice,
        ]
      );
    }

    await client.query("COMMIT");

    return order;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

// GET ALL ORDERS OF COMPANY
const getOrders = async (companyId) => {
  const result = await pool.query(
    `SELECT *
     FROM orders
     WHERE company_id = $1
     ORDER BY id ASC`,
    [companyId]
  );

  return result.rows;
};

// GET ONE ORDER OF COMPANY
const getOrderById = async (id, companyId) => {
  const result = await pool.query(
    `SELECT *
     FROM orders
     WHERE id = $1
       AND company_id = $2`,
    [id, companyId]
  );

  const order = result.rows[0];
  if (!order) {
    return null;
  }

  const itemsResult = await pool.query(
    `SELECT
       oi.product_id AS "productId",
       oi.quantity,
       oi.unit_price AS "unitPrice"
     FROM order_items oi
     INNER JOIN orders o ON o.id = oi.order_id
     WHERE oi.order_id = $1
       AND o.company_id = $2
     ORDER BY oi.id ASC`,
    [id, companyId]
  );

  return {
    ...order,
    items: itemsResult.rows.map((item) => ({
      productId: Number(item.productId),
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
    })),
  };
};

// UPDATE ORDER OF COMPANY
const updateOrder = async (
  id,
  companyId,
  customerId,
  orderDate,
  status,
  items
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // CHECK ORDER BELONGS TO SAME COMPANY
    const existingOrder = await client.query(
      `SELECT id
       FROM orders
       WHERE id = $1
         AND company_id = $2`,
      [id, companyId]
    );

    if (existingOrder.rows.length === 0) {
      await client.query("ROLLBACK");
      return null;
    }

    // CHECK CUSTOMER BELONGS TO SAME COMPANY
    const customerResult = await client.query(
      `SELECT id
       FROM customers
       WHERE id = $1
         AND company_id = $2`,
      [customerId, companyId]
    );

    if (customerResult.rows.length === 0) {
      const error = new Error(
        "Customer does not belong to this company"
      );
      error.statusCode = 400;
      throw error;
    }

    // CHECK ALL PRODUCTS BELONG TO SAME COMPANY
    for (const item of items) {
      const productResult = await client.query(
        `SELECT id
         FROM products
         WHERE id = $1
           AND company_id = $2`,
        [item.productId, companyId]
      );

      if (productResult.rows.length === 0) {
        const error = new Error(
          `Product ${item.productId} does not belong to this company`
        );
        error.statusCode = 400;
        throw error;
      }
    }

    // CALCULATE TOTAL
    let totalAmount = 0;

    for (const item of items) {
      totalAmount +=
        Number(item.quantity) * Number(item.unitPrice);
    }

    // UPDATE ORDER
    const orderResult = await client.query(
      `UPDATE orders
       SET customer_id = $1,
           order_date = $2,
           status = $3,
           total_amount = $4
       WHERE id = $5
         AND company_id = $6
       RETURNING *`,
      [
        customerId,
        orderDate,
        status,
        totalAmount,
        id,
        companyId,
      ]
    );

    const order = orderResult.rows[0];

    // DELETE OLD ITEMS
    await client.query(
      "DELETE FROM order_items WHERE order_id = $1",
      [id]
    );

    // INSERT NEW ITEMS
    for (const item of items) {
      await client.query(
        `INSERT INTO order_items
        (
          order_id,
          product_id,
          quantity,
          unit_price
        )
        VALUES ($1, $2, $3, $4)`,
        [
          id,
          item.productId,
          item.quantity,
          item.unitPrice,
        ]
      );
    }

    await client.query("COMMIT");

    return order;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

// DELETE ORDER OF COMPANY
const deleteOrder = async (id, companyId) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const orderCheck = await client.query(
      `SELECT *
       FROM orders
       WHERE id = $1
         AND company_id = $2`,
      [id, companyId]
    );

    if (orderCheck.rows.length === 0) {
      await client.query("ROLLBACK");
      return null;
    }

    await client.query(
      "DELETE FROM order_items WHERE order_id = $1",
      [id]
    );

    const orderResult = await client.query(
      `DELETE FROM orders
       WHERE id = $1
         AND company_id = $2
       RETURNING *`,
      [id, companyId]
    );

    await client.query("COMMIT");

    return orderResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

module.exports = {
  createOrder,
  getOrders,
  getOrderById,
  updateOrder,
  deleteOrder,
};