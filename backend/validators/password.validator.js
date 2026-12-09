const { body } = require("express-validator");

const MIN_PASSWORD_BYTES = 8;
const MAX_PASSWORD_BYTES = 72; // bcrypt silently truncates inputs beyond 72 UTF-8 bytes

const COMMON_WEAK_PASSWORDS = new Set([
  "password",
  "password1",
  "password1!",
  "password123",
  "password@1",
  "password@123",
  "p@ssword",
  "p@ssword1",
  "p@ssword1!",
  "p@ssw0rd",
  "passw0rd!",
  "admin123",
  "admin@123",
  "admin123!",
  "welcome1",
  "welcome1!",
  "welcome@123",
  "qwerty123",
  "qwerty123!",
  "qwerty@123",
  "changeme1",
  "changeme1!",
  "letmein1!",
  "abc12345!",
  "abcd@1234",
  "12345678",
  "12345678!",
  "12345678a!",
  "markaz@123",
]);

/**
 * Validate password complexity, UTF-8 byte bounds (8-72), and weak-password exclusions.
 */
const validateStrongPasswordValue = (value) => {
  if (typeof value !== "string") {
    throw new Error("Password must be a string");
  }

  if (!/\S/.test(value)) {
    throw new Error("Password cannot be empty or whitespace only");
  }

  const byteLength = Buffer.byteLength(value, "utf8");
  if (byteLength < MIN_PASSWORD_BYTES) {
    throw new Error(
      `Password must be at least ${MIN_PASSWORD_BYTES} UTF-8 bytes long`
    );
  }

  if (byteLength > MAX_PASSWORD_BYTES) {
    throw new Error(
      `Password must not exceed ${MAX_PASSWORD_BYTES} UTF-8 bytes`
    );
  }

  if (!/[A-Z]/.test(value)) {
    throw new Error("Password must include at least one uppercase letter");
  }

  if (!/[a-z]/.test(value)) {
    throw new Error("Password must include at least one lowercase letter");
  }

  if (!/[0-9]/.test(value)) {
    throw new Error("Password must include at least one number");
  }

  if (!/[^A-Za-z0-9\s]/.test(value)) {
    throw new Error("Password must include at least one special character");
  }

  if (COMMON_WEAK_PASSWORDS.has(value.trim().toLowerCase())) {
    throw new Error("Password is too common and easily guessed");
  }

  return true;
};

/**
 * Build express-validator rules enforcing the shared strong password policy on a field.
 */
const strongPasswordRule = (fieldName = "password") =>
  body(fieldName).custom((value) => validateStrongPasswordValue(value));

module.exports = {
  MIN_PASSWORD_BYTES,
  MAX_PASSWORD_BYTES,
  COMMON_WEAK_PASSWORDS,
  validateStrongPasswordValue,
  strongPasswordRule,
};
