#!/bin/bash

# QR Generator - Deployment Script voor DigitalOcean
# Usage: ./deploy.sh [server-ip] [domain]

set -e  # Exit on error

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Variables
SERVER_IP=${1:-"your-server-ip"}
DOMAIN=${2:-"qr.jouwdomain.com"}
PROJECT_DIR="/var/www/qr-generator"
REPO_URL="https://github.com/yourusername/openai-apps-sdk-examples.git"
BRANCH="feature/qr-code-generator"

echo -e "${GREEN}🚀 Starting QR Generator Deployment${NC}"
echo "Server: $SERVER_IP"
echo "Domain: $DOMAIN"
echo ""

# Check if SSH key is set up
if ! ssh -o BatchMode=yes -o ConnectTimeout=5 root@$SERVER_IP exit 2>/dev/null; then
    echo -e "${RED}❌ Cannot connect to server. Setup SSH keys first!${NC}"
    exit 1
fi

echo -e "${YELLOW}📦 Step 1: Syncing code to server...${NC}"
rsync -avz --exclude 'node_modules' \
    --exclude '.git' \
    --exclude 'dist' \
    --exclude 'logs' \
    --exclude '.env' \
    ./ root@$SERVER_IP:$PROJECT_DIR/

echo -e "${YELLOW}🔧 Step 2: Installing dependencies...${NC}"
ssh root@$SERVER_IP << EOF
    cd $PROJECT_DIR
    pnpm install
    pnpm build
EOF

echo -e "${YELLOW}⚙️  Step 3: Updating PM2 config...${NC}"
ssh root@$SERVER_IP << EOF
    cd $PROJECT_DIR
    sed -i "s|ASSET_BASE_URL:.*|ASSET_BASE_URL: 'https://$DOMAIN/assets'|" deployment/ecosystem.config.js
    mkdir -p logs

    # Copy PM2 config to project root
    cp deployment/ecosystem.config.js .

    # Start or restart PM2
    if pm2 list | grep -q qr-mcp-server; then
        echo "Restarting existing PM2 process..."
        pm2 restart ecosystem.config.js
    else
        echo "Starting new PM2 process..."
        pm2 start ecosystem.config.js
        pm2 save
    fi

    # Show status
    pm2 status qr-mcp-server
EOF

echo -e "${YELLOW}🌐 Step 4: Configuring Nginx...${NC}"
ssh root@$SERVER_IP << EOF
    # Update domain in Nginx config
    sed -i "s|server_name .*;|server_name $DOMAIN;|" $PROJECT_DIR/deployment/nginx-subdomain.conf

    # Copy to Nginx sites-available
    sudo cp $PROJECT_DIR/deployment/nginx-subdomain.conf /etc/nginx/sites-available/qr-generator

    # Enable site
    sudo ln -sf /etc/nginx/sites-available/qr-generator /etc/nginx/sites-enabled/

    # Test Nginx config
    sudo nginx -t

    # Reload Nginx
    sudo systemctl reload nginx
EOF

echo -e "${YELLOW}🔒 Step 5: Setting up SSL...${NC}"
ssh root@$SERVER_IP << EOF
    # Check if certbot is installed
    if ! command -v certbot &> /dev/null; then
        echo "Installing certbot..."
        sudo apt update
        sudo apt install -y certbot python3-certbot-nginx
    fi

    # Get SSL certificate
    echo "Getting SSL certificate for $DOMAIN..."
    sudo certbot --nginx -d $DOMAIN --non-interactive --agree-tos --email admin@$DOMAIN || echo "SSL setup failed, continuing without HTTPS..."
EOF

echo -e "${GREEN}✅ Step 6: Testing deployment...${NC}"
ssh root@$SERVER_IP << EOF
    echo "Testing endpoints..."

    # Test health check
    curl -f http://localhost:3000/mcp || echo "⚠️  MCP server not responding on localhost"

    # Test via Nginx
    curl -f http://$DOMAIN/health || echo "⚠️  Nginx health check failed"

    # Show PM2 logs
    echo ""
    echo "Recent PM2 logs:"
    pm2 logs qr-mcp-server --lines 20 --nostream
EOF

echo ""
echo -e "${GREEN}✨ Deployment Complete!${NC}"
echo ""
echo "🔗 URLs:"
echo "  MCP Endpoint: https://$DOMAIN/mcp"
echo "  Assets: https://$DOMAIN/assets/"
echo "  Health: https://$DOMAIN/health"
echo ""
echo "📝 Next steps:"
echo "  1. Add connector in ChatGPT: https://$DOMAIN/mcp"
echo "  2. Test: 'Generate a QR code for https://openai.com'"
echo ""
echo "🔍 Monitoring:"
echo "  ssh root@$SERVER_IP 'pm2 logs qr-mcp-server'"
echo "  ssh root@$SERVER_IP 'pm2 monit'"
