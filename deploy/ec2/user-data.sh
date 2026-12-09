#!/bin/bash
# EC2 user data for the CRM backend (Amazon Linux 2023, t3.micro).
# Paste this into "Advanced details -> User data" when launching the instance.
# It installs Node.js, nginx and the CloudWatch agent, pulls config from
# SSM Parameter Store, creates the DB tables and starts the API with PM2.
#
# >>> EDIT THESE TWO LINES BEFORE LAUNCHING <<<
REPO_URL="https://github.com/munesha1/Markaz-CRM.git"
REPO_BRANCH="aws-deployment"
AWS_REGION="us-east-1"

set -euxo pipefail
exec > >(tee /var/log/crm-user-data.log) 2>&1

APP_DIR=/opt/crm
PARAM_PATH=/crm/prod

# 1. Packages: git, nginx, CloudWatch agent, Node.js 22 (NodeSource)
dnf install -y git nginx amazon-cloudwatch-agent
curl -fsSL https://rpm.nodesource.com/setup_22.x | bash -
dnf install -y nodejs
npm install -g pm2

# 1 GB swap so the React build fits in a t3.micro's 1 GB of RAM
if [ ! -f /swapfile ]; then
  dd if=/dev/zero of=/swapfile bs=1M count=1024
  chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  echo "/swapfile swap swap defaults 0 0" >> /etc/fstab
fi

# 2. Code: backend dependencies + React build (served by the Node server)
git clone --branch "$REPO_BRANCH" "$REPO_URL" "$APP_DIR"
chown -R ec2-user:ec2-user "$APP_DIR"
sudo -u ec2-user bash -c "cd $APP_DIR/backend && npm ci --omit=dev"
sudo -u ec2-user bash -c "cd $APP_DIR/frontend && npm ci && npm run build"

# 3. Config: SSM Parameter Store -> backend/.env (secrets never live in git)
cp "$APP_DIR/deploy/ec2/load-env-from-ssm.sh" /usr/local/bin/crm-load-env
chmod +x /usr/local/bin/crm-load-env
crm-load-env "$AWS_REGION" "$PARAM_PATH" "$APP_DIR/backend/.env"
chown ec2-user:ec2-user "$APP_DIR/backend/.env"
chmod 600 "$APP_DIR/backend/.env"

# 4. Database tables (idempotent)
sudo -u ec2-user bash -c "cd $APP_DIR/backend && npm run db:init"

# 5. Start the API on port 3001 with PM2 and keep it running across reboots
sudo -u ec2-user bash -c "cd $APP_DIR/backend && pm2 start server.js --name crm-api && pm2 save"
env PATH="$PATH:/usr/bin" pm2 startup systemd -u ec2-user --hp /home/ec2-user
systemctl enable pm2-ec2-user

# 6. nginx: public port 80 -> 127.0.0.1:3001
cp "$APP_DIR/deploy/ec2/nginx-crm.conf" /etc/nginx/conf.d/crm.conf
systemctl enable --now nginx

# 7. CloudWatch agent: ships PM2 logs + memory/disk metrics
cp "$APP_DIR/deploy/ec2/cloudwatch-agent.json" /opt/aws/amazon-cloudwatch-agent/etc/crm-agent.json
/opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl \
  -a fetch-config -m ec2 -s -c file:/opt/aws/amazon-cloudwatch-agent/etc/crm-agent.json

echo "CRM backend bootstrap finished"
