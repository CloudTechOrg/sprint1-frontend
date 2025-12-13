#!/bin/bash
set -e

#############################################
# Configuration
#############################################
API_SERVER_IP="api_server_private_ip" # APIサーバのPrivateIPを設定してください
GITHUB_REPO="https://github.com/CloudTechOrg/sprint1-frontend.git"
GITHUB_BRANCH="main"
#############################################

# Update system
dnf update -y

# Install nginx and git
dnf install -y nginx git

# Start and enable nginx
systemctl start nginx
systemctl enable nginx

# Clone repository from GitHub (files at root level)
cd /tmp
git clone -b $GITHUB_BRANCH $GITHUB_REPO repo

# Copy frontend files to nginx directory
cp -r repo/* /usr/share/nginx/html/
rm -rf repo

# Update config.js to use relative path (via reverse proxy)
cat > /usr/share/nginx/html/config.js << 'CONFIGEOF'
const CONFIG = {
    API_BASE_URL: '/api'
};
CONFIGEOF

# Configure nginx with reverse proxy for API
cat > /etc/nginx/conf.d/default.conf << NGINXEOF
server {
    listen 80;
    server_name _;

    # Serve static frontend files
    location / {
        root /usr/share/nginx/html;
        index index.html;
        try_files \$uri \$uri/ /index.html;
    }

    # Reverse proxy for API requests
    location /api/ {
        proxy_pass http://$API_SERVER_IP:8080/api/;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
NGINXEOF

# Set permissions
chown -R nginx:nginx /usr/share/nginx/html
chmod -R 755 /usr/share/nginx/html

# Restart nginx to apply proxy config
systemctl restart nginx
