const pool = require("../../config/database");

const ENTITY_TABLE_MAP = {
  company: { table: "companies", isCompany: true },
  employee: { table: "employees" },
  customer: { table: "customers" },
  product: { table: "products" },
  order: { table: "orders" },
  invoice: { table: "invoices" },
  calendar: { table: "calendar_events" },
  task: { table: "tasks" },
};

const verifyEntityOwnership = async (companyId, entityType, entityId) => {
  if (!entityType && (entityId === null || entityId === undefined)) {
    return;
  }

  const mapping = ENTITY_TABLE_MAP[entityType];
  if (!mapping) {
    const error = new Error("Invalid entity type");
    error.statusCode = 400;
    throw error;
  }

  if (mapping.isCompany) {
    if (Number(entityId) !== Number(companyId)) {
      const error = new Error("Referenced company does not belong to this tenant");
      error.statusCode = 400;
      throw error;
    }
    const companyRes = await pool.query(
      `SELECT id FROM companies WHERE id = $1`,
      [entityId]
    );
    if (companyRes.rows.length === 0) {
      const error = new Error("Referenced company not found");
      error.statusCode = 400;
      throw error;
    }
    return;
  }

  const entityRes = await pool.query(
    `SELECT id FROM ${mapping.table} WHERE id = $1 AND company_id = $2`,
    [entityId, companyId]
  );

  if (entityRes.rows.length === 0) {
    const error = new Error("Referenced entity does not belong to this company");
    error.statusCode = 400;
    throw error;
  }
};

// CREATE FILE RECORD
const createFile = async ({
  companyId,
  uploadedBy,
  originalName,
  s3Key,
  s3Bucket,
  mimeType,
  sizeBytes,
  entityType = null,
  entityId = null,
}) => {
  const result = await pool.query(
    `INSERT INTO files
    (
      company_id,
      uploaded_by,
      original_name,
      s3_key,
      s3_bucket,
      mime_type,
      size_bytes,
      entity_type,
      entity_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *`,
    [
      companyId,
      uploadedBy,
      originalName,
      s3Key,
      s3Bucket,
      mimeType,
      sizeBytes,
      entityType,
      entityId,
    ]
  );

  return result.rows[0];
};

// GET ALL FILES OF COMPANY
const getFiles = async (companyId, { entityType, entityId } = {}) => {
  const conditions = ["company_id = $1"];
  const params = [companyId];

  if (entityType) {
    params.push(entityType);
    conditions.push(`entity_type = $${params.length}`);
  }

  if (entityId) {
    params.push(entityId);
    conditions.push(`entity_id = $${params.length}`);
  }

  const result = await pool.query(
    `SELECT *
     FROM files
     WHERE ${conditions.join(" AND ")}
     ORDER BY created_at DESC, id DESC`,
    params
  );

  return result.rows;
};

// GET ONE FILE OF COMPANY
const getFileById = async (id, companyId) => {
  const result = await pool.query(
    `SELECT *
     FROM files
     WHERE id = $1
       AND company_id = $2`,
    [id, companyId]
  );

  return result.rows[0];
};

// DELETE FILE RECORD OF COMPANY
const deleteFile = async (id, companyId) => {
  const result = await pool.query(
    `DELETE FROM files
     WHERE id = $1
       AND company_id = $2
     RETURNING *`,
    [id, companyId]
  );

  return result.rows[0];
};

module.exports = {
  verifyEntityOwnership,
  createFile,
  getFiles,
  getFileById,
  deleteFile,
};
