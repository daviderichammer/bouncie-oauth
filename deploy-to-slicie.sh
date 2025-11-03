#!/bin/bash
# Deployment script for Bouncie OAuth web application to Slicie server

set -e

# Configuration
REMOTE_USER="${SLICIE_USER}"
REMOTE_HOST="${SLICIE_IP_ADDRESS}"
REMOTE_PASSWORD="${SLICIE_PASSWORD}"
REMOTE_DIR="/var/www/bouncie-oauth"
DOMAIN="bouncie.drivemanagement.com"
DATABASE_URL="${DATABASE_URL}"

echo "=== Bouncie OAuth Web Application Deployment ==="
echo ""
echo "Target: ${REMOTE_USER}@${REMOTE_HOST}"
echo "Directory: ${REMOTE_DIR}"
echo "Domain: ${DOMAIN}"
echo ""

# Check if required environment variables are set
if [ -z "$REMOTE_USER" ] || [ -z "$REMOTE_HOST" ] || [ -z "$REMOTE_PASSWORD" ]; then
    echo "Error: Missing required environment variables:"
    echo "  SLICIE_USER, SLICIE_IP_ADDRESS, SLICIE_PASSWORD"
    exit 1
fi

if [ -z "$DATABASE_URL" ]; then
    echo "Error: DATABASE_URL environment variable not set"
    exit 1
fi

# Install sshpass if not available
if ! command -v sshpass &> /dev/null; then
    echo "Installing sshpass..."
    sudo apt-get update -qq
    sudo apt-get install -y sshpass
fi

# Function to run remote commands
run_remote() {
    sshpass -p "$REMOTE_PASSWORD" ssh -o StrictHostKeyChecking=no "${REMOTE_USER}@${REMOTE_HOST}" "$@"
}

# Function to copy files
copy_file() {
    sshpass -p "$REMOTE_PASSWORD" scp -o StrictHostKeyChecking=no "$1" "${REMOTE_USER}@${REMOTE_HOST}:$2"
}

echo "Step 1: Creating remote directory..."
run_remote "mkdir -p ${REMOTE_DIR}"

echo "Step 2: Copying deployment package..."
copy_file "/home/ubuntu/bouncie-oauth-deploy.tar.gz" "${REMOTE_DIR}/"

echo "Step 3: Extracting files..."
run_remote "cd ${REMOTE_DIR} && tar -xzf bouncie-oauth-deploy.tar.gz && rm bouncie-oauth-deploy.tar.gz"

echo "Step 3b: Copying production package.json..."
copy_file "/home/ubuntu/bouncie-oauth/package.production.json" "${REMOTE_DIR}/package.json"

echo "Step 4: Installing Node.js if needed..."
run_remote "command -v node || (curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt-get install -y nodejs)"

echo "Step 5: Installing production dependencies..."
run_remote "cd ${REMOTE_DIR} && npm install"

echo "Step 6: Creating environment file..."
run_remote "cat > ${REMOTE_DIR}/.env << 'EOF'
DATABASE_URL=${DATABASE_URL}
BOUNCIE_CLIENT_ID=${BOUNCIE_CLIENT_ID}
BOUNCIE_CLIENT_SECRET=${BOUNCIE_CLIENT_SECRET}
BOUNCIE_API_KEY=${BOUNCIE_API_KEY}
NODE_ENV=production
PORT=3000
EOF"

echo "Step 7: Setting up systemd service..."
run_remote "cat > /etc/systemd/system/bouncie-oauth.service << 'EOF'
[Unit]
Description=Bouncie OAuth Web Application
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=${REMOTE_DIR}
EnvironmentFile=${REMOTE_DIR}/.env
ExecStart=/usr/local/bin/node ${REMOTE_DIR}/dist/index.js
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF"

echo "Step 8: Installing nginx if needed..."
run_remote "command -v nginx || apt-get install -y nginx"

echo "Step 9: Installing certbot for SSL..."
run_remote "command -v certbot || (apt-get update && apt-get install -y certbot python3-certbot-nginx)"

echo "Step 10: Configuring nginx..."
run_remote "cat > /etc/nginx/sites-available/bouncie-oauth << 'EOF'
server {
    listen 80;
    server_name ${DOMAIN};

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \\\$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \\\$host;
        proxy_set_header X-Real-IP \\\$remote_addr;
        proxy_set_header X-Forwarded-For \\\$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \\\$scheme;
        proxy_cache_bypass \\\$http_upgrade;
    }
}
EOF"

run_remote "ln -sf /etc/nginx/sites-available/bouncie-oauth /etc/nginx/sites-enabled/"
run_remote "nginx -t && systemctl reload nginx"

echo "Step 11: Starting application..."
run_remote "systemctl daemon-reload"
run_remote "systemctl enable bouncie-oauth"
run_remote "systemctl restart bouncie-oauth"

echo "Step 12: Waiting for application to start..."
sleep 5

echo "Step 13: Checking application status..."
run_remote "systemctl status bouncie-oauth --no-pager" || true

echo "Step 14: Setting up SSL certificate..."
echo "Running certbot to obtain SSL certificate..."
run_remote "certbot --nginx -d ${DOMAIN} --non-interactive --agree-tos --email admin@${DOMAIN} --redirect" || echo "SSL setup failed or already configured"

echo ""
echo "=== Deployment Complete ==="
echo ""
echo "Application URL: https://${DOMAIN}"
echo ""
echo "To check logs:"
echo "  ssh ${REMOTE_USER}@${REMOTE_HOST}"
echo "  journalctl -u bouncie-oauth -f"
echo ""
echo "To restart the application:"
echo "  ssh ${REMOTE_USER}@${REMOTE_HOST}"
echo "  systemctl restart bouncie-oauth"
echo ""
echo "Update Bouncie redirect URL to:"
echo "  https://${DOMAIN}/callback"
echo ""
