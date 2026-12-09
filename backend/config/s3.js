require("dotenv").config({
  path: require("path").resolve(__dirname, "../.env"),
});

const { S3Client } = require("@aws-sdk/client-s3");

const AWS_REGION = process.env.AWS_REGION;
const AWS_S3_BUCKET = process.env.AWS_S3_BUCKET;

// Uses the AWS SDK default credential provider chain (IAM role on EC2, env vars, etc.)
// Keep the S3 bucket private; objects are accessed only via authenticated backend routes.
const s3Client = new S3Client({
  region: AWS_REGION,
});

module.exports = {
  s3Client,
  AWS_REGION,
  AWS_S3_BUCKET,
};
