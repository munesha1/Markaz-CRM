# FAST TRACK: deploy on AWS in ~2 hours (10 services, $0)

Shorter version of [DEPLOYMENT.md](DEPLOYMENT.md): no CloudFront. The EC2 server hosts both
the website and the API, so your live URL is `http://<EC2 public IP>`.

**10 services:** IAM · EC2 · RDS · S3 · VPC · CloudWatch · Budgets · Lambda · SNS · Systems Manager

**Rules:** stay in ONE region (top-right of console, pick **US East (N. Virginia)**) ·
NAT gateway = **None** · RDS = **Free tier / Single-AZ** · take a screenshot after every step.

Passwords: use **letters and numbers only** (no `#`, quotes or spaces).

---

### 1. Budget — 2 min (R7)
Search **Budgets** → Create budget → *Use a template* → **Zero spend budget** (or Monthly cost
budget $5) → your email → Create.

### 2. SNS topic — 3 min (optional service)
Search **SNS** → Topics → Create topic → **Standard** → name `crm-alerts` → Create.
→ Create subscription → Protocol **Email** → your email → Create. **Click the link in the email.**
Copy the **Topic ARN**.

### 3. VPC + firewall — 5 min (R5)
Search **VPC** → Create VPC → **VPC and more** → name `crm` → 2 AZs, 2 public, 2 private subnets
→ **NAT gateways: None** → **VPC endpoints: S3 Gateway** → Create.

Security groups → Create:
- `crm-ec2-sg`, VPC `crm-vpc`: Inbound **HTTP 80 from Anywhere-IPv4**. Nothing else.
- `crm-rds-sg`, VPC `crm-vpc`: Inbound **PostgreSQL 5432**, source = **crm-ec2-sg**.

### 4. RDS database — 5 min clicking, then ~10 min waiting (R3) — START THIS EARLY
Search **RDS** → Create database → Standard create → **PostgreSQL** → Template **Free tier**
- DB identifier `crm-db`, master username `crm_admin`, **self managed** password (write it down)
- Instance **db.t4g.micro** (or db.t3.micro), storage 20 GB, **untick storage autoscaling**
- VPC **crm-vpc**, new DB subnet group, **Public access: No**, security group **crm-rds-sg** (remove *default*)
- Additional configuration → Initial database name **`crm_db`**, untick Performance Insights / Enhanced monitoring
→ Create. Keep going while it builds; you'll need its **Endpoint** in step 7.

### 5. S3 bucket — 2 min (R4)
Search **S3** → Create bucket → name **`crm-files-<yourgroupname>`** (must start with `crm-files-`)
→ keep **Block all public access** ON → Create.
Then: bucket → Properties → **Bucket Versioning → Enable** (counts as "configure").

### 6. IAM — 10 min (R1)
**a) Role for the server.** IAM → Policies → Create policy → JSON → paste
`deploy/iam/ec2-backend-role-policy.json` → name `crm-ec2-app-policy`.
Roles → Create role → AWS service **EC2** → tick `crm-ec2-app-policy`,
`AmazonSSMManagedInstanceCore`, `CloudWatchAgentServerPolicy` → name **`crm-ec2-role`**.

**b) Role for Lambda.** Policy from `deploy/iam/lambda-notifier-role-policy.json` → name
`crm-lambda-policy`. Role → AWS service **Lambda** → tick it + `AWSLambdaBasicExecutionRole`
→ name **`crm-lambda-role`**.

**c) Users for the 3 members.** User groups → create `CRM-Admins` (AdministratorAccess),
`CRM-Developers` (AmazonEC2FullAccess, AmazonRDSFullAccess, AmazonS3FullAccess),
`CRM-Auditors` (ReadOnlyAccess). Users → create 3 users (one per member, console access) and put
each in a group. Root MFA: account name (top right) → Security credentials → Assign MFA device.

### 7. Parameter Store — 3 min (Systems Manager, secrets)
Search **Systems Manager** → Parameter Store → Create parameter:
- Name **`/crm/prod/DOTENV`** · Tier Standard · Type **SecureString** · Value (fill in the `<...>`):
```
NODE_ENV=production
PORT=3001
TRUST_PROXY=1
DB_HOST=<RDS endpoint from step 4, e.g. crm-db.xxxx.us-east-1.rds.amazonaws.com>
DB_PORT=5432
DB_NAME=crm_db
DB_USER=crm_admin
DB_PASSWORD=<your RDS password>
DB_SSL=true
JWT_SECRET=<type 50 random letters and numbers>
AWS_REGION=us-east-1
AWS_S3_BUCKET=<your bucket name from step 5>
```
(Wait until RDS shows **Available** to copy the endpoint.)

### 8. EC2 server — 5 min + ~10 min setup (R2)
Search **EC2** → Launch instance:
- Name `crm-backend` · **Amazon Linux 2023** · **t3.micro** · Key pair: **Proceed without**
- Network settings → Edit → VPC **crm-vpc** · a **public** subnet · Auto-assign public IP **Enable**
  · Select existing security group **crm-ec2-sg**
- Advanced details → IAM instance profile **crm-ec2-role** · **User data**: paste ALL of
  `deploy/ec2/user-data.sh` (change `AWS_REGION` if you're not in us-east-1)
→ Launch. Wait ~10 minutes (it installs, builds and starts everything).

Open **`http://<Public IPv4 address>`** → you should see the CRM. **That's your live URL.**
Check health: `http://<IP>/api/health` → `{"status":"OK","database":"Connected"}`.

If not working: instance → Connect → **Session Manager** → Connect →
`sudo tail -50 /var/log/crm-user-data.log`

### 9. Lambda — 5 min (R8)
Search **Lambda** → Create function → `crm-file-upload-notifier` · Runtime **Node.js 22.x** ·
Change default execution role → *Use existing* → **crm-lambda-role** → Create.
- Code tab: delete everything in `index.mjs`, paste `deploy/lambda/file-upload-notifier/index.mjs` → **Deploy**
- Configuration → Environment variables → `SNS_TOPIC_ARN` = Topic ARN from step 2
- **Add trigger** → S3 → your bucket → All object create events → prefix `companies/` → tick acknowledgment → Add

Test: in the app, register a company → log in → **Files** → upload a PDF → you get an email.

### 10. CloudWatch — 5 min (R6)
Search **CloudWatch** → Alarms → Create alarm → Select metric → EC2 → Per-Instance →
`crm-backend` **CPUUtilization** → Greater than **70** → Notification: SNS **crm-alerts** →
name `crm-high-cpu` → Create. (Second alarm: Lambda → `Errors` of the function ≥ 1.)
Logs → Log groups → `/crm/backend/app` shows the app's logs (screenshot it).

---

### CRUD evidence (report)
In the app: **Customers** → Add → view → Edit → Delete. Screenshot each.
Database proof: EC2 → Connect → Session Manager, then:
```bash
sudo dnf install -y postgresql16
set -a; source /opt/crm/backend/.env; set +a
PGPASSWORD="$DB_PASSWORD" psql "host=$DB_HOST dbname=$DB_NAME user=$DB_USER sslmode=require" -c "SELECT * FROM customers;"
```

### Delete one resource (required)
e.g. delete a test file in the S3 bucket, or a second test alarm. Screenshot it.

### After the viva
Terminate EC2 → delete RDS (no final snapshot) → empty + delete bucket → delete Lambda →
delete VPC → delete alarms, SNS topic, parameter, IAM roles/users.
