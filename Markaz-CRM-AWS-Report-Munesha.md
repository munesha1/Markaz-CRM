# Introduction to Cloud Computing: CCP
# Markaz CRM on AWS

| Name | Registration No. | Services owned |
|---|---|---|
| Munesha | 02-134241-070 | EC2, VPC, RDS, CloudWatch, Systems Manager, IAM, S3, Lambda, Billing and Budgets, CloudTrail |

| Item | Details |
|---|---|
| Live application | http://markaz-crm.duckdns.org |
| GitHub repository | https://github.com/munesha1/Markaz-CRM |
| Cloud | Amazon Web Services (Free plan), region Asia Pacific (Sydney) ap-southeast-2 |

---

## 1. Product Recap

Markaz CRM is a web-based CRM for small businesses. A company registers on the site and gets its own workspace, and its staff log in with one of four roles: Super Admin, Admin, Manager or Employee. Inside the workspace they can manage employees, customers, products, orders, invoices, calendar events and tasks, and see a dashboard. Each company can only see its own data.

The front end is made in React, the backend is Node.js with Express, and the data is stored in PostgreSQL. For this assignment we put the whole system on AWS using the Free plan, so we did not pay anything.

### Changes from Assignment 1

- We picked AWS for everything and stayed in one region (Sydney) to keep things simple.
- The React website is served by the same EC2 server as the backend, instead of hosting it separately. This means one server and one link.
- We store settings like the database password in Systems Manager Parameter Store, because AWS Secrets Manager is not free.
- We used a free DuckDNS name (markaz-crm.duckdns.org) so the site has a proper link instead of only an IP address.
- We added CloudTrail to keep a record of actions done in the account.

## 2. Services We Used

| # | AWS service | Area | What we use it for | Fig. | Owner |
|---|---|---|---|---|---|
| 1 | IAM | R1 Identity | Roles so the server and Lambda can use other services without keys, users for members, MFA on root | 8 | Munesha |
| 2 | Amazon EC2 | R2 Compute | MARKAZ-CRM-Server (t3.micro) runs the website and the backend API | 5, 6 | Munesha |
| 3 | Amazon RDS | R3 Database | PostgreSQL database that stores all the CRM data | - | Munesha |
| 4 | Amazon S3 | R4 Storage | Private bucket for documents uploaded from the app | 7 | Munesha |
| 5 | Amazon VPC | R5 Network | Network for the server and database, with security group rules | 6 | Munesha |
| 6 | Amazon CloudWatch | R6 Monitoring | CPU usage of the server and logs | 10 | Munesha |
| 7 | Billing and Budgets | R7 Cost | Monthly budget with an email alert | - | Munesha |
| 8 | AWS Lambda | R8 Serverless | crm-invoice-processor function for invoice files | 9 | Munesha |
| 9 | Systems Manager | Optional: secrets | Parameter Store for app settings and passwords | - | Munesha |
| 10 | AWS CloudTrail | Optional: auditing | Keeps a log of who did what in the AWS account | - | Munesha |

The user opens markaz-crm.duckdns.org, which points to the public IP of our EC2 server. nginx on the server passes the request to the Node.js app, which sends back the React website and handles all /api requests. The app saves and reads data from the PostgreSQL database on RDS. Documents go to a private S3 bucket, and the server gets permission for this through its IAM role, not through access keys. Lambda handles invoice files in S3. CloudWatch shows how the server is doing, CloudTrail records account activity, and the budget warns us if any cost appears.

## 4. Security, Network and Cost Settings

### 4.1 IAM

- MFA is turned on for the root account, and the root account is not used for daily work.
- MARKAZ-CRM-S3-Role is attached to the EC2 server so the app can upload and download files in S3 without saving any keys in the code.
- PowerUserRole is the execution role of the Lambda function.
- Each member works with their own IAM user. Passwords and keys are never pushed to GitHub (the .env file is in .gitignore).

### 4.2 Network

- The EC2 server runs inside a VPC in a public subnet, so it can be reached from the internet.
- The server's security group only opens the ports the website needs.
- The database is not public. Its security group only accepts PostgreSQL connections (port 5432) from the EC2 server.
- The S3 bucket blocks all public access. Files can only be downloaded through the app after login.

### 4.3 Cost control

- The account is on the AWS Free plan, which cannot charge us unless we upgrade to a paid plan.
- We set a monthly budget in Billing and Cost Management with an email alert.
- We used small free-tier sizes (t3.micro for EC2), did not create a NAT gateway or load balancer, and will delete everything after the viva.

## 5. Execution

- Figure 5: EC2 instance MARKAZ-CRM-Server running (t3.micro, 3/3 checks passed)
- Figure 6: EC2 instance details with its public IPv4 address
- Figure 7: S3 bucket for uploaded files in the Sydney region
- Figure 8: IAM roles: MARKAZ-CRM-S3-Role for EC2 and the Lambda role
- Figure 9: Lambda function crm-invoice-processor (Node.js)
- Figure 10: CloudWatch CPU utilization of MARKAZ-CRM-Server

### Service lifecycle

| Service | Created | Configured | Checked |
|---|---|---|---|
| EC2 | MARKAZ-CRM-Server | IAM role, security group, app setup | Running, 3/3 checks, site opens |
| S3 | crm-saas-platform-files-2026 | Public access blocked | Bucket listed, files uploaded from app |
| IAM | MARKAZ-CRM-S3-Role, Lambda role | Attached role to EC2 | Roles page shows last activity |
| Lambda | crm-invoice-processor | Node.js runtime and code | Function list |
| CloudWatch | EC2 metrics | CPU graph for the server | Graph shows activity |
| RDS | PostgreSQL database | Private, only reachable from EC2 | App health check shows database connected |

## 6. CRUD

We used the Customers page to test Create, Read, Update and Delete. Every change is saved in the customers table in the RDS database.

| Operation | What we do in the app | Request sent to the backend |
|---|---|---|
| Create | Customers, Add Customer, fill the form, Save | POST /api/customers |
| Read | Open the Customers list or view one customer | GET /api/customers |
| Update | Edit a customer, change the phone number, Save | PUT /api/customers/:id |
| Delete | Delete a customer and confirm | DELETE /api/customers/:id |

The same operations work for employees, products, orders, invoices, calendar events and tasks.

## 7. Question 2

### 7.1 How the services work together

All the services depend on each other. The VPC is the network where the EC2 server and the database live. The security groups decide who can talk to whom: anyone can open the website, but only the EC2 server can connect to the database. If this rule is wrong, the app cannot load any data.

The EC2 server runs the app. It gets its settings, like the database password, from Systems Manager Parameter Store, and it uses its IAM role to put files into S3 and get them back. When an invoice file is added to S3, Lambda can process it. CloudWatch collects the server's CPU usage and logs so we can see if something is wrong, and CloudTrail records every action done in the account. The budget in Billing watches the cost of all of these.

### 7.2 A problem we faced

| Step | Details |
|---|---|
| Problem | After moving to the cloud, the database was empty and the app gave errors on every page, even though it worked on our laptop. |
| Cause | On the laptop the tables had been created by hand, so there was no file in the project that creates them. A new cloud database starts empty, so the queries were looking for tables that did not exist. |
| Solution | We wrote a schema.sql file with all the tables and a small script (npm run db:init) that creates them. Now the tables are created automatically when the app is set up on the server. |

## 8. Problems Faced

| Problem | Why it happened | How we fixed it |
|---|---|---|
| Empty database in the cloud | No file in the project created the tables | Added schema.sql and npm run db:init |
| Could not sign in to the AWS console ("Bad request") | An old sign-in session, and we mixed up root user and IAM user sign-in | Started sign-in again and chose root user email |
| Worry about surprise charges | Some options like NAT gateway and bigger database sizes cost money | Used the Free plan, small sizes, no NAT gateway, and set a budget |
| Passwords must not go to GitHub | The app reads the database password from a .env file | Kept .env out of Git and stored the values in Parameter Store |
| The IP address link was hard to share | EC2 only gives a numeric public IP | Pointed a free DuckDNS name to the server IP |

## 9. Member Contribution and Clean-up

| Member | Services | Other work |
|---|---|---|
| Munesha | EC2, VPC, RDS, CloudWatch, Systems Manager, IAM, S3, Lambda, Billing and Budgets, CloudTrail | Built the CRM modules, deployed the app on AWS, domain setup, file upload page, deployment files and database schema, report |

After the viva we will delete everything: terminate the EC2 instance, delete the RDS database, empty and delete the S3 bucket, delete the Lambda function, remove the security groups, CloudWatch items and parameters, delete the IAM roles, and then check the Billing page shows no charges.
