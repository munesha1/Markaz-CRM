// AWS Lambda (Node.js 22.x) — triggered by S3 "ObjectCreated" on the private files bucket.
// Reads the object's metadata (set by the backend on upload) and publishes a
// notification to the SNS topic, which emails the CRM admins.
//
// Environment variables:  SNS_TOPIC_ARN
// Execution role needs:   s3:GetObject on the bucket, sns:Publish on the topic,
//                         AWSLambdaBasicExecutionRole (CloudWatch Logs)
import { S3Client, HeadObjectCommand } from "@aws-sdk/client-s3";
import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";

const s3 = new S3Client({});
const sns = new SNSClient({});

const formatSize = (bytes) =>
  bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(1)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

export const handler = async (event) => {
  const records = event.Records || [];

  for (const record of records) {
    const bucket = record.s3.bucket.name;
    const key = decodeURIComponent(record.s3.object.key.replace(/\+/g, " "));
    const size = record.s3.object.size || 0;

    let originalName = key.split("/").pop();
    let uploadedBy = "unknown";
    let companyId = key.split("/")[1] || "unknown";

    try {
      const head = await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
      const meta = head.Metadata || {};
      if (meta["original-name"]) originalName = decodeURIComponent(meta["original-name"]);
      if (meta["uploaded-by"]) uploadedBy = meta["uploaded-by"];
      if (meta["company-id"]) companyId = meta["company-id"];
    } catch (error) {
      console.warn("Could not read object metadata:", error.name);
    }

    const message = [
      "A new document was uploaded to the CRM.",
      "",
      `File:        ${originalName}`,
      `Size:        ${formatSize(size)}`,
      `Company ID:  ${companyId}`,
      `User ID:     ${uploadedBy}`,
      `S3 location: s3://${bucket}/${key}`,
      `Time:        ${record.eventTime}`,
    ].join("\n");

    await sns.send(
      new PublishCommand({
        TopicArn: process.env.SNS_TOPIC_ARN,
        Subject: `CRM: new file uploaded (${originalName})`.slice(0, 99),
        Message: message,
      })
    );

    console.log(JSON.stringify({ type: "file-uploaded", bucket, key, size, companyId, uploadedBy }));
  }

  return { processed: records.length };
};
