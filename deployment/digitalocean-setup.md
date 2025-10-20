# DigitalOcean Deployment Guide - QR Generator

Deze guide laat zien hoe je de QR Generator MCP server naast je Laravel app op DigitalOcean draait.

## 📋 Wat je nodig hebt

- DigitalOcean droplet met Laravel app
- Node.js 18+ geïnstalleerd
- PM2 voor process management
- Nginx als reverse proxy
- Domain of subdomain (bijv. qr.jouwdomain.com)

## 1️⃣ Server Voorbereiding

### Installeer Node.js (als nog niet gebeurd)

```bash
# SSH naar je DigitalOcean droplet
ssh root@your-server-ip

# Installeer Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Installeer pnpm
npm install -g pnpm

# Installeer PM2 (process manager)
npm install -g pm2
```

## 2️⃣ Deploy QR Generator Code

```bash
# Maak project directory (naast je Laravel app)
cd /var/www
sudo mkdir qr-generator
sudo chown $USER:$USER qr-generator
cd qr-generator

# Clone of upload je code
# Optie A: Via git
git clone <your-repo-url> .
git checkout feature/qr-code-generator

# Optie B: Via rsync vanaf lokaal
# rsync -avz --exclude 'node_modules' \
#   /Users/feyseel/WebstormProjects/openai-apps-sdk-examples/ \
#   root@your-server-ip:/var/www/qr-generator/

# Installeer dependencies
pnpm install

# Build widgets
pnpm build
```

## 3️⃣ PM2 Process Setup

Maak PM2 config bestand:

```bash
# Maak ecosystem.config.js
cat > ecosystem.config.js << 'EOF'
module.exports = {
  apps: [
    {
      name: 'qr-mcp-server',
      cwd: '/var/www/qr-generator/qr_server_node',
      script: 'src/server.ts',
      interpreter: 'node',
      interpreter_args: '--loader tsx',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        ASSET_BASE_URL: 'https://qr.jouwdomain.com/assets'
      },
      error_file: '/var/www/qr-generator/logs/error.log',
      out_file: '/var/www/qr-generator/logs/out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      merge_logs: true,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M'
    }
  ]
};
EOF

# Maak logs directory
mkdir -p logs

# Start met PM2
pm2 start ecosystem.config.js
pm2 save
pm2 startup

# Check status
pm2 status
pm2 logs qr-mcp-server
```

## 4️⃣ Nginx Configuration

### Optie A: Subdomain (qr.jouwdomain.com)

```bash
# Maak Nginx config
sudo nano /etc/nginx/sites-available/qr-generator

# Plak deze config:
```

```nginx
# QR Generator MCP Server + Assets
server {
    listen 80;
    server_name qr.jouwdomain.com;

    # SSL later toevoegen met certbot
    # listen 443 ssl http2;
    # ssl_certificate /etc/letsencrypt/live/qr.jouwdomain.com/fullchain.pem;
    # ssl_certificate_key /etc/letsencrypt/live/qr.jouwdomain.com/privkey.pem;

    # Static assets
    location /assets/ {
        alias /var/www/qr-generator/assets/;
        expires 1y;
        add_header Cache-Control "public, immutable";
        add_header Access-Control-Allow-Origin "*";
        add_header Access-Control-Allow-Methods "GET, OPTIONS";
    }

    # MCP Server endpoints
    location /mcp {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;

        # SSE support
        proxy_set_header Connection '';
        proxy_buffering off;
        proxy_cache off;
        chunked_transfer_encoding off;

        # Headers
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # CORS
        add_header Access-Control-Allow-Origin "*" always;
        add_header Access-Control-Allow-Methods "GET, POST, OPTIONS" always;
        add_header Access-Control-Allow-Headers "Content-Type" always;

        if ($request_method = OPTIONS) {
            return 204;
        }
    }

    # Health check
    location /health {
        return 200 "OK";
        add_header Content-Type text/plain;
    }
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/qr-generator /etc/nginx/sites-enabled/

# Test config
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
```

### Optie B: Same domain as Laravel (jouwdomain.com/qr)

Voeg toe aan je bestaande Laravel Nginx config:

```nginx
server {
    # ... je bestaande Laravel config ...

    # QR Generator assets
    location /qr/assets/ {
        alias /var/www/qr-generator/assets/;
        expires 1y;
        add_header Cache-Control "public, immutable";
        add_header Access-Control-Allow-Origin "*";
    }

    # QR MCP endpoints
    location /qr/mcp {
        proxy_pass http://localhost:3000/mcp;
        # ... rest van proxy config zoals hierboven ...
    }

    # Laravel routes (moet als laatste)
    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }
}
```

## 5️⃣ SSL Certificaat (Let's Encrypt)

```bash
# Installeer certbot (als nog niet gedaan)
sudo apt install certbot python3-certbot-nginx

# Verkrijg SSL certificaat
sudo certbot --nginx -d qr.jouwdomain.com

# Auto-renewal is standaard enabled
sudo certbot renew --dry-run
```

## 6️⃣ Update MCP Server Config

```bash
# Update ASSET_BASE_URL in ecosystem.config.js
nano ecosystem.config.js

# Wijzig ASSET_BASE_URL naar:
# 'https://qr.jouwdomain.com/assets'
# of
# 'https://jouwdomain.com/qr/assets'

# Herstart server
pm2 restart qr-mcp-server
```

## 7️⃣ Firewall Setup

```bash
# Check huidige firewall
sudo ufw status

# Open poorten (als nog niet open)
sudo ufw allow 'Nginx Full'
sudo ufw allow 22/tcp  # SSH
sudo ufw enable
```

## 8️⃣ ChatGPT Configuratie

1. Ga naar ChatGPT → Settings → Connectors → Create
2. Vul in:
   - Name: `QR Generator`
   - URL: `https://qr.jouwdomain.com/mcp`
   - Description: `Generate customizable QR codes`
3. Test met: "Generate a QR code for https://openai.com"

## 🔍 Troubleshooting

### Check logs

```bash
# PM2 logs
pm2 logs qr-mcp-server

# Nginx error log
sudo tail -f /var/log/nginx/error.log

# Nginx access log
sudo tail -f /var/log/nginx/access.log
```

### Restart services

```bash
# Restart MCP server
pm2 restart qr-mcp-server

# Restart Nginx
sudo systemctl restart nginx

# Check process
pm2 status
netstat -tulpn | grep 3000
```

### Test endpoints

```bash
# Test health check
curl https://qr.jouwdomain.com/health

# Test assets
curl -I https://qr.jouwdomain.com/assets/qr-generator-2d2b.js

# Test MCP endpoint
curl -X GET https://qr.jouwdomain.com/mcp
```

## 📊 Monitoring

### Setup monitoring met PM2 Plus (optioneel)

```bash
# Register op pm2.io
pm2 link <secret-key> <public-key>

# Monitor met
pm2 monit
```

### Resource limits

```bash
# Check resource gebruik
pm2 show qr-mcp-server

# Set memory limit (in ecosystem.config.js)
max_memory_restart: '500M'
```

## 🔄 Updates deployen

```bash
cd /var/www/qr-generator

# Pull updates
git pull origin feature/qr-code-generator

# Install dependencies
pnpm install

# Rebuild assets
pnpm build

# Restart server
pm2 restart qr-mcp-server

# Check
pm2 logs qr-mcp-server
```

## 🔐 Security Best Practices

1. **Rate limiting** (Nginx):
```nginx
limit_req_zone $binary_remote_addr zone=mcp_limit:10m rate=10r/s;

location /mcp {
    limit_req zone=mcp_limit burst=20;
    # ... rest van config ...
}
```

2. **Firewall**: Alleen noodzakelijke poorten open
3. **Updates**: Regelmatig `apt update && apt upgrade`
4. **Backups**: Setup DigitalOcean snapshots
5. **Monitoring**: Alerts voor downtime

## 📝 Checklist

- [ ] Node.js & PM2 geïnstalleerd
- [ ] Code gedeployed naar `/var/www/qr-generator`
- [ ] Dependencies geïnstalleerd (`pnpm install`)
- [ ] Widgets gebuild (`pnpm build`)
- [ ] PM2 draait MCP server op port 3000
- [ ] Nginx geconfigureerd voor reverse proxy
- [ ] SSL certificaat geïnstalleerd
- [ ] Firewall geconfigureerd
- [ ] ChatGPT connector toegevoegd
- [ ] Testen: QR codes werken in ChatGPT
