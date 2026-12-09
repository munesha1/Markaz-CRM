# Deploying the CRM SaaS Platform on AWS (Free plan, $0)

This guide deploys the app with **11 AWS services** (all 8 required + 3 optional) for
CSC-490 Assignment 3. Follow the steps **in order**: later steps need names/IDs from earlier ones.

> Region used everywhere below: **us-east-1 (N. Virginia)**. Pick one region and never change it.

---

## 0. How this stays completely free

New AWS accounts (opened after 15 July 2025) can choose the **Free plan**: up to **$200 in
credits for 6 months** ($100 at sign-up plus up to $100 more for activities such as launching
EC2, creating an RDS database and setting a budget). On the Free plan **AWS cannot charge your
card**; when credits or the 6 months run out, the account is paused, not billed.

Rules that keep you inside the credits:

| Do | Never do |
|---|---|
| Choose **Free plan** at sign-up and **never click "Upgrade to Paid plan"** | Create a **NAT Gateway** (≈ $32/month) — the VPC wizard offers one, pick **None** |
| EC2 **t3.micro**, RDS **db.t4g.micro / db.t3.micro**, Single-AZ, 20 GB | RDS **Multi-AZ**, Aurora, bigger instance classes |
| Parameter Store **Standard** parameters (free) | **Secrets Manager** ($0.40/secret), **Route 53** hosted zone ($0.50), **Load Balancer** |
| Set log retention to 7 days | Leave resources running after the viva |

Expected credit burn ≈ **$25/month** (EC2 ≈ $8, public IPv4 ≈ $3.6, RDS ≈ $12, storage ≈ $2;
S3/Lambda/SNS/CloudFront/CloudWatch/Budgets stay inside always-free limits). That is ≈ 4 months
of runway from the first $100 alone.

> Use **one** member's account to host everything. The other two members sign in with their own
> IAM users (Step 1), which is also what the assignment's IAM requirement asks for.

---

## 1. Architecture

```mermaid
flowchart LR
  U[Browser / Postman] -->|HTTPS| CF[CloudFront<br/>+ CloudFront Function]
  CF -->|/* static files, OAC| S3F[(S3 frontend bucket<br/>private)]
  CF -->|/api/* HTTP :80<br/>CloudFront IPs only| EC2

  subgraph VPC[crm-vpc 10.0.0.0/16]
    subgraph PUB[Public subnet]
      EC2[EC2 t3.micro<br/>nginx -> Node/Express<br/>sg: crm-ec2-sg]
    end
    subgraph PRIV[Private subnets x2]
      RDS[(RDS PostgreSQL<br/>db.t4g.micro<br/>sg: crm-rds-sg)]
    end
    S3EP[S3 gateway endpoint]
  end

  EC2 -->|5432 SSL| RDS
  EC2 -->|via endpoint| S3P[(S3 files bucket<br/>private)]
  EC2 -. reads config/secrets .-> SSM[SSM Parameter Store]
  EC2 -. logs + metrics .-> CW[CloudWatch Logs/Alarms]
  S3P -->|ObjectCreated event| L[Lambda<br/>file-upload-notifier]
  L --> SNS[SNS topic crm-alerts]
  CW -->|alarm| SNS
  SNS -->|email| Team[Team members]
  B[AWS Budgets] -->|email| Team
  IAM[IAM users/groups/roles] -. permissions .- EC2 & L
```

Request flow: the browser only ever talks to `https://<id>.cloudfront.net`. Static pages come
from S3; anything under `/api/*` is forwarded to nginx on EC2, which proxies to the Node API.
The API reads/writes PostgreSQL on RDS (private subnet, no internet access) and stores uploads in
a private S3 bucket. Each upload fires an S3 event → Lambda → SNS email.

### Service implementation table (put this in the report)

| # | Service | Area | Purpose in the CRM | Suggested owner |
|---|---|---|---|---|
| 1 | **IAM** | R1 Identity | 3 groups + 3 users (one per member), 2 service roles, root MFA | Member C |
| 2 | **Amazon EC2** | R2 Compute | Runs the Node/Express API (nginx + PM2) | Member A |
| 3 | **Amazon RDS for PostgreSQL** | R3 Database | All CRM data: companies, customers, orders, invoices, tasks… | Member B |
| 4 | **Amazon S3** | R4 Object storage | Private bucket for uploaded documents + private bucket for the React build | Member B |
| 5 | **Amazon VPC** (+ security groups, S3 endpoint) | R5 Network | Own VPC, public/private subnets, firewall rules | Member A |
| 6 | **Amazon CloudWatch** | R6 Monitoring | App/nginx logs, metric filter on HTTP 5xx, CPU + error alarms | Member A |
| 7 | **AWS Budgets** (Billing & Cost Mgmt) | R7 Cost | Monthly budget + email alerts, Free-plan credit tracking | Member C |
| 8 | **AWS Lambda** | R8 Serverless | `file-upload-notifier`: S3 upload event → email via SNS | Member C |
| 9 | **Amazon CloudFront** | Optional: CDN / static hosting | HTTPS URL, serves React app, routes `/api/*` to EC2 | Member B |
| 10 | **Amazon SNS** | Optional: notification | `crm-alerts` topic: alarm + upload emails | Member C |
| 11 | **AWS Systems Manager** (Parameter Store + Session Manager) | Optional: secrets management | DB password and JWT secret as SecureStrings; shell access without SSH keys | Member A |

Each member owns at least 3 services. Swap names to match who actually did the work.

---

## 2. Step-by-step

### Step 0 — Account, root MFA, budget FIRST (R7)

1. Sign up at aws.amazon.com/free and choose **Free plan**.
2. Root user → top-right account name → **Security credentials** → **Assign MFA device**
   (authenticator app). Screenshot this.
3. **Billing and Cost Management → Budgets → Create budget**
   - *Use a template* → **Monthly cost budget**, name `crm-monthly-budget`, amount **$5**,
     email recipients: all three members.
   - Then create a second one: **Customize → Cost budget**, $1, alerts at **50% / 80% / 100%
     actual** and **100% forecasted**. In *Advanced options* make sure **Credits are NOT
     included**, so the budget shows real usage that the credits are paying for.
4. Billing → **Free Tier** page: screenshot remaining credits (needed for the report).

### Step 1 — IAM users, groups, MFA (R1)

Create these **groups** (IAM → User groups → Create):

| Group | Policies (least privilege for the job) |
|---|---|
| `CRM-Admins` | `AdministratorAccess` (only the account owner, used instead of root) |
| `CRM-InfraOps` | `AmazonEC2FullAccess`, `AmazonVPCFullAccess`, `CloudWatchFullAccess`, `AmazonSSMFullAccess` |
| `CRM-DataStorage` | `AmazonRDSFullAccess`, `AmazonS3FullAccess`, `CloudFrontFullAccess` |
| `CRM-FrontendDeployers` | custom policy from `deploy/iam/group-frontend-deployer-policy.json` (fill bucket/distribution later) |
| `CRM-Auditors` | `ReadOnlyAccess`, `AWSBillingReadOnlyAccess` |

Create **one IAM user per member** (console access, force password reset), e.g. `crm-memberA`,
`crm-memberB`, `crm-memberC`, and add each to the group(s) for the services they own. Each member
enables **MFA on their own IAM user**. From now on **log out of root** and use your IAM user.

> Never create access keys for root. If you use the AWS CLI for `deploy-frontend.ps1`, create an
> access key only for the deployer user, keep it in `aws configure` on your PC, never in Git.

### Step 2 — SNS topic (optional service)

SNS → Topics → Create → **Standard**, name `crm-alerts`. Create one **Email subscription** per
member and click the confirmation link in each inbox. Copy the **Topic ARN**.

### Step 3 — VPC, subnets, firewall (R5)

1. VPC → **Create VPC** → **VPC and more**:
   - Name `crm`, IPv4 CIDR `10.0.0.0/16`, **2 AZs**, **2 public + 2 private subnets**
   - **NAT gateways: None** ← important for cost
   - **VPC endpoints: S3 Gateway** (free; lets EC2 reach S3 privately)
   - DNS hostnames + DNS resolution: **enabled**
2. VPC → Security groups → **Create** `crm-ec2-sg` (in `crm-vpc`):
   - Inbound: **HTTP 80**, source = **Managed prefix list**
     `com.amazonaws.global.cloudfront.origin-facing` (only CloudFront can reach the server)
   - **No SSH (22) rule** — we use Session Manager instead
   - Outbound: default (all)
3. Create `crm-rds-sg`:
   - Inbound: **PostgreSQL 5432**, source = **`crm-ec2-sg`** (security group, not an IP)
   - Nothing else.

### Step 4 — S3 buckets (R4)

Bucket names are global; add your group name, e.g. `crm-files-group7` and `crm-frontend-group7`.

1. **Files bucket** `crm-files-<group>`: Block *all* public access ✅, default encryption SSE-S3,
   Bucket Versioning **enabled** (show this as a "configure" step). Permissions → Bucket policy →
   paste `deploy/iam/files-bucket-deny-insecure-transport.json` (replace `FILES_BUCKET_NAME`).
2. **Frontend bucket** `crm-frontend-<group>`: Block all public access ✅ (CloudFront reads it
   through OAC, the bucket is never public). Don't enable static website hosting.

### Step 5 — RDS PostgreSQL (R3)

RDS → Create database → **Standard create**:

| Setting | Value |
|---|---|
| Engine | PostgreSQL (latest 16.x/17.x) |
| Template | **Free tier** (if not shown: *Dev/Test* and set the rest manually) |
| Deployment | **Single-AZ** |
| Identifier / master user | `crm-db` / `crm_admin` |
| Password | strong, **no `'` character** (you'll store it in Parameter Store) |
| Instance class | **db.t4g.micro** (or db.t3.micro) |
| Storage | gp2/gp3 **20 GB**, **storage autoscaling OFF** |
| Connectivity | VPC `crm-vpc`, *create new DB subnet group*, **Public access: No**, SG **crm-rds-sg** (remove `default`) |
| Additional config | Initial database name **`crm_db`**, backup retention 1 day, **Performance Insights off**, **Enhanced monitoring off** |

Wait until status is *Available*; copy the **Endpoint**.

### Step 6 — SSM Parameter Store (secrets, optional service)

Systems Manager → Parameter Store → Create parameter (Tier **Standard**). Create all of these
under `/crm/prod/` (the EC2 bootstrap turns them into `backend/.env`):

| Name | Type | Value |
|---|---|---|
| `/crm/prod/NODE_ENV` | String | `production` |
| `/crm/prod/PORT` | String | `3001` |
| `/crm/prod/TRUST_PROXY` | String | `2` |
| `/crm/prod/DB_HOST` | String | RDS endpoint |
| `/crm/prod/DB_PORT` | String | `5432` |
| `/crm/prod/DB_NAME` | String | `crm_db` |
| `/crm/prod/DB_USER` | String | `crm_admin` |
| `/crm/prod/DB_PASSWORD` | **SecureString** (key `alias/aws/ssm`) | RDS password |
| `/crm/prod/DB_SSL` | String | `true` |
| `/crm/prod/JWT_SECRET` | **SecureString** | 64+ random chars* |
| `/crm/prod/AWS_REGION` | String | `us-east-1` |
| `/crm/prod/AWS_S3_BUCKET` | String | `crm-files-<group>` |
| `/crm/prod/CORS_ORIGINS` | String | `https://example.invalid` (updated in Step 9) |

\* Generate locally: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

### Step 7 — IAM roles for EC2 and Lambda (R1, least privilege)

1. IAM → Policies → Create → JSON → paste `deploy/iam/ec2-backend-role-policy.json`, replace
   `FILES_BUCKET_NAME`, `REGION`, `ACCOUNT_ID`. Name `crm-ec2-app-policy`.
2. IAM → Roles → Create → **AWS service: EC2** → attach `crm-ec2-app-policy`,
   `AmazonSSMManagedInstanceCore`, `CloudWatchAgentServerPolicy` → name **`crm-ec2-role`**.
3. Policy from `deploy/iam/lambda-notifier-role-policy.json` → `crm-lambda-notifier-policy`.
   Role → **AWS service: Lambda** → attach it + `AWSLambdaBasicExecutionRole` → **`crm-lambda-role`**.

The app has **no AWS access keys anywhere**: EC2 and Lambda get temporary credentials from their roles.

### Step 8 — EC2 backend (R2)

1. Push this repository to GitHub (public repo is fine, there are no secrets in it).
2. Edit the first lines of `deploy/ec2/user-data.sh`: `REPO_URL` and `AWS_REGION`.
3. EC2 → Launch instance:
   - Name `crm-backend`, AMI **Amazon Linux 2023**, type **t3.micro**
   - Key pair: **Proceed without a key pair** (Session Manager is used)
   - Network: `crm-vpc`, a **public** subnet, **Auto-assign public IP: Enable**, SG **crm-ec2-sg**
   - Storage 8 GB gp3
   - Advanced → **IAM instance profile: crm-ec2-role**, **Metadata version: V2 only**,
     **User data**: paste the whole edited `user-data.sh`
4. Wait ~5 minutes. Then EC2 → select instance → **Connect → Session Manager → Connect**:
   ```bash
   sudo tail -n 30 /var/log/crm-user-data.log      # should end with "bootstrap finished"
   curl -s localhost/api/health                     # {"status":"OK","database":"Connected"}
   sudo -u ec2-user pm2 status
   ```
5. Copy the instance's **Public IPv4 DNS** (`ec2-x-x-x-x.compute-1.amazonaws.com`).
   Optional: allocate an **Elastic IP** and associate it so the DNS name never changes if you
   stop/start the instance (same price as the normal public IP while attached).

### Step 9 — CloudFront (HTTPS + static hosting, optional service)

1. CloudFront → Functions → Create `crm-spa-rewrite` → paste `deploy/cloudfront/spa-rewrite.js`
   → Save → **Publish**.
2. Create distribution (if asked for a pricing plan choose **Free / $0** or pay-as-you-go —
   both are $0 at this traffic):
   - **Origin 1**: `crm-frontend-<group>` S3 bucket, **Origin access control** → *Create new OAC*.
   - Default behavior: Viewer protocol **Redirect HTTP to HTTPS**, cache policy
     **CachingOptimized**, Function association → *Viewer request* → **CloudFront Function
     `crm-spa-rewrite`**. WAF: **Do not enable**. Default root object: `index.html`.
3. After creating: **Origins → Create origin**: domain = EC2 **Public IPv4 DNS**, protocol
   **HTTP only**, port 80. Name `crm-ec2-api`.
4. **Behaviors → Create behavior**: path pattern **`/api/*`**, origin `crm-ec2-api`,
   Viewer **Redirect HTTP to HTTPS**, Allowed methods **GET, HEAD, OPTIONS, PUT, POST, PATCH,
   DELETE**, cache policy **CachingDisabled**, origin request policy
   **AllViewerExceptHostHeader**. No function on this behavior.
5. Copy the bucket policy CloudFront shows for the S3 origin (or use
   `deploy/iam/frontend-bucket-policy.json`) into the **frontend** bucket's policy.
6. Update `/crm/prod/CORS_ORIGINS` to `https://<id>.cloudfront.net`, then in Session Manager:
   ```bash
   sudo crm-load-env us-east-1 /crm/prod /opt/crm/backend/.env
   sudo -u ec2-user pm2 restart crm-api --update-env
   ```
7. Test: `https://<id>.cloudfront.net/api/health` → `{"status":"OK","database":"Connected"}`.

### Step 10 — Upload the React app

Option A (CLI, as an IAM user in `CRM-FrontendDeployers`):
```powershell
.\deploy\deploy-frontend.ps1 -Bucket crm-frontend-<group> -DistributionId <DISTRIBUTION_ID>
```
Option B (console): `cd frontend; npm ci; npm run build`, then upload **the contents** of
`frontend/dist` (not the folder itself) to the frontend bucket and create a CloudFront
invalidation for `/*`.

Open `https://<id>.cloudfront.net` → **Register company** → log in. That URL is your **live URL**.

### Step 11 — Lambda (R8)

Lambda → Create function → *Author from scratch*: `crm-file-upload-notifier`, runtime
**Node.js 22.x**, execution role **crm-lambda-role**.

- Code: replace `index.mjs` with `deploy/lambda/file-upload-notifier/index.mjs` → **Deploy**.
- Configuration → Environment variables: `SNS_TOPIC_ARN` = your topic ARN.
- **Add trigger** → S3 → bucket `crm-files-<group>`, event **All object create events**,
  prefix `companies/`.
- Test: in the app open **Files**, upload a PDF → within seconds every member gets an email.
  Lambda → Monitor → *View CloudWatch logs* shows the `file-uploaded` log line.

### Step 12 — CloudWatch monitoring + alarms (R6)

The EC2 agent already sends logs to `/crm/backend/app`, `/crm/backend/errors`, `/crm/nginx/access`.

1. **Metric filter**: Log groups → `/crm/backend/app` → *Metric filters* → Create:
   pattern `{ $.type = "access" && $.status >= 500 }`, namespace `CRM/App`, metric
   `Http5xxCount`, value `1`, default 0.
2. **Alarms** (Alarms → Create, action = SNS topic `crm-alerts`):
   - `crm-ec2-high-cpu`: EC2 → `CPUUtilization` of `crm-backend` **> 70%** for 1 × 5 min
   - `crm-api-5xx`: `CRM/App` → `Http5xxCount` Sum **≥ 5** in 5 min
   - `crm-lambda-errors`: Lambda → `Errors` of `crm-file-upload-notifier` **≥ 1** in 5 min
3. Optional: a dashboard `crm` with the CPU, 5xx and Lambda invocation graphs (3 free).

Demonstrate an alarm firing: temporarily set the CPU threshold to 1% → you get an email →
set it back (this is also good "configure/update" lifecycle evidence).

---

## 3. CRUD evidence for the report

App CRUD (do it in the UI, e.g. **Customers** or **Tasks**): Create → Read (list/view) →
Update → Delete. After each step, show the row in the database. RDS PostgreSQL has no browser
query editor, so use CLI output from Session Manager:

```bash
sudo dnf install -y postgresql16
source <(sudo sed 's/^/export /' /opt/crm/backend/.env)
PGPASSWORD="$DB_PASSWORD" psql "host=$DB_HOST dbname=$DB_NAME user=$DB_USER sslmode=require" \
  -c "SELECT id, first_name, last_name, email, created_at FROM customers ORDER BY id DESC LIMIT 5;"
```

Postman: base URL `https://<id>.cloudfront.net/api`
- `POST /users/login` body `{"email": "...", "password": "..."}` → copy `token`
- Then add header `Authorization: Bearer <token>` to `GET/POST /customers`,
  `PUT /customers/:id`, `DELETE /customers/:id`, `POST /files/upload` (form-data, key `file`).

## 4. Service lifecycle evidence checklist

For every service take **create**, **configure/update**, and **verify** screenshots with the
account name visible (top-right). Examples of an "update": enable S3 versioning, change an alarm
threshold, edit a security-group rule, change a Lambda env var, rotate a Parameter Store value,
change RDS backup retention. Show **deletion** of at least one resource before the viva
(e.g. delete a test file in S3, a test parameter, or a temporary alarm).

## 5. Clean-up AFTER the viva (in this order)

1. CloudFront: disable distribution → wait → delete; delete function `crm-spa-rewrite` and the OAC
2. Lambda function `crm-file-upload-notifier` (+ its log group)
3. EC2: terminate `crm-backend`; **release the Elastic IP** if you created one
4. RDS: delete `crm-db` (uncheck final snapshot), then delete its DB subnet group; delete manual snapshots
5. S3: empty and delete both buckets (with versioning: *Empty* deletes all versions)
6. VPC: delete `crm-vpc` (removes subnets, route tables, S3 endpoint, security groups)
7. CloudWatch alarms, metric filter, log groups `/crm/*`, dashboard
8. SNS topic; Parameter Store `/crm/prod/*`; IAM roles, custom policies, users/groups
9. Keep the budget until the account is closed; check **Billing → Bills** shows $0

## 6. Troubleshooting

| Symptom | Cause → fix |
|---|---|
| `https://…/api/health` gives **502/504** | EC2 not reachable from CloudFront: SG must allow port 80 from the CloudFront prefix list; check `curl localhost/api/health` on the instance; origin must be the EC2 **DNS name**, protocol HTTP |
| health says `Disconnected` | `crm-rds-sg` must allow 5432 from `crm-ec2-sg`; `DB_SSL=true`; check `/crm/prod/DB_*` values, then re-run `crm-load-env` and `pm2 restart` |
| User data didn't finish | `sudo cat /var/log/crm-user-data.log`; most often a wrong `REPO_URL` (private repo) or the role is missing SSM permissions |
| Deep link like `/customers` shows **AccessDenied** | `crm-spa-rewrite` not published or not associated with the default behavior |
| API GET requests return **401** only through CloudFront | `/api/*` behavior must use origin request policy **AllViewerExceptHostHeader** so the `Authorization` header is forwarded |
| Uploads fail with "Failed to upload file" | `/crm/prod/AWS_S3_BUCKET` wrong or `crm-ec2-app-policy` bucket name wrong |
| No upload email | SNS subscription not confirmed, wrong `SNS_TOPIC_ARN`, or trigger prefix isn't `companies/` |
| Session Manager can't connect | Instance needs `AmazonSSMManagedInstanceCore` in its role and a public IP (no NAT) — reboot after attaching the role |

## 7. Official documentation used (cite in the report)

- AWS Free Tier / Free plan: https://aws.amazon.com/free/ and https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier.html
- IAM best practices: https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html
- VPC with public/private subnets: https://docs.aws.amazon.com/vpc/latest/userguide/create-vpc.html
- CloudFront origin-facing prefix list: https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/LocationsOfEdgeServers.html
- CloudFront OAC for S3: https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html
- RDS PostgreSQL: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_PostgreSQL.html
- Parameter Store: https://docs.aws.amazon.com/systems-manager/latest/userguide/systems-manager-parameter-store.html
- Session Manager: https://docs.aws.amazon.com/systems-manager/latest/userguide/session-manager.html
- CloudWatch agent: https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/Install-CloudWatch-Agent.html
- Lambda S3 trigger: https://docs.aws.amazon.com/lambda/latest/dg/with-s3-example.html
- AWS Budgets: https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-create.html
