const pool = require("../../config/database");

// CREATE PRODUCT
const createProduct = async (
  name,
  description,
  type,
  price,
  companyId
) => {
  const result = await pool.query(
    `INSERT INTO products
    (
      name,
      description,
      type,
      price,
      company_id
    )
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *`,
    [
      name,
      description,
      type,
      price,
      companyId,
    ]
  );

  return result.rows[0];
};

// GET ALL PRODUCTS OF COMPANY
const getProducts = async (companyId) => {
  const result = await pool.query(
    `SELECT *
     FROM products
     WHERE company_id = $1
     ORDER BY id ASC`,
    [companyId]
  );

  return result.rows;
};

// GET ONE PRODUCT OF COMPANY
const getProductById = async (id, companyId) => {
  const result = await pool.query(
    `SELECT *
     FROM products
     WHERE id = $1
       AND company_id = $2`,
    [id, companyId]
  );

  return result.rows[0];
};

// UPDATE PRODUCT OF COMPANY
const updateProduct = async (
  id,
  name,
  description,
  type,
  price,
  companyId
) => {
  const result = await pool.query(
    `UPDATE products
     SET name = $1,
         description = $2,
         type = $3,
         price = $4
     WHERE id = $5
       AND company_id = $6
     RETURNING *`,
    [
      name,
      description,
      type,
      price,
      id,
      companyId,
    ]
  );

  return result.rows[0];
};

// DELETE PRODUCT OF COMPANY
const deleteProduct = async (id, companyId) => {
  const result = await pool.query(
    `DELETE FROM products
     WHERE id = $1
       AND company_id = $2
     RETURNING *`,
    [id, companyId]
  );

  return result.rows[0];
};

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
};