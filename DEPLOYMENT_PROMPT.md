# Bouncie OAuth Integration - Fresh Deployment Prompt

## Project Overview

Deploy a complete Bouncie vehicle tracking integration system consisting of two components:

1. **Web Application**: A React/Node.js application with OAuth 2.0 authentication that displays vehicle reports (last movement time and current location) for all vehicles in a Bouncie account
2. **Python Script**: A standalone command-line script for Ubuntu servers that generates the same vehicle reports and can be scheduled via cron

The web application must be deployed to a production server with HTTPS, proper routing, and SSL certificates.

## Repository

**GitHub Repository**: https://github.com/daviderichammer/bouncie-oauth

The repository contains a complete working implementation with all necessary code, configuration files, and documentation.

## Server Environment

**Target Server Details:**
- **IP Address**: 198.91.25.229 (Slicie server)
- **Domain**: bouncie.drivemanagement.com (DNS A record already configured)
- **Operating System**: Ubuntu with systemd
- **Existing Infrastructure**: 
  - Kubernetes (K3s) cluster running
  - Traefik ingress controller on ports 80/443
  - Nginx installed
  - cert-manager for automatic SSL certificate provisioning
  - Node.js v20 installed

**Architecture:**
```
Internet → Traefik (80/443) → Nginx (8080) → Node.js App (3000)
```

## Required Credentials

You will need the following credentials from the user:

### 1. Bouncie API Credentials
- **Client ID**: OAuth application client ID from Bouncie Developer Portal
- **Client Secret**: OAuth application client secret from Bouncie Developer Portal
- **Redirect URI**: Must be set to `https://bouncie.drivemanagement.com/callback` in Bouncie Developer Portal

### 2. Server Access Credentials
- **SSH Username**: For server 198.91.25.229
- **SSH Password or Key**: For authentication
- **Sudo Access**: Required for systemd service management and Nginx configuration

### 3. Database Credentials (if not using existing)
- The application uses MySQL/TiDB for storing OAuth tokens
- Database connection string format: `mysql://user:password@host:port/database`

## Deployment Steps

### Phase 1: Clone and Configure Application

1. **SSH into the server**:
   ```bash
   ssh username@198.91.25.229
   ```

2. **Clone the repository**:
   ```bash
   cd /var/www
   sudo git clone https://github.com/daviderichammer/bouncie-oauth.git
   cd bouncie-oauth
   ```

3. **Install dependencies**:
   ```bash
   pnpm install
   ```

4. **Configure environment variables**:
   Create a `.env` file in the project root with the following variables:
   ```env
   # Bouncie API Configuration
   BOUNCIE_CLIENT_ID=your_client_id_here
   BOUNCIE_CLIENT_SECRET=your_client_secret_here
   BOUNCIE_REDIRECT_URI=https://bouncie.drivemanagement.com/callback
   
   # Database Configuration
   DATABASE_URL=mysql://user:password@host:port/database
   
   # JWT Secret (generate a random string)
   JWT_SECRET=generate_random_secret_here
   
   # Application Configuration
   VITE_APP_TITLE=Bouncie Vehicle Tracker
   NODE_ENV=production
   PORT=3000
   ```

5. **Initialize database schema**:
   ```bash
   pnpm db:push
   ```

6. **Build the application**:
   ```bash
   pnpm build
   ```

### Phase 2: Configure Systemd Service

1. **Create systemd service file**:
   ```bash
   sudo nano /etc/systemd/system/bouncie-oauth.service
   ```

2. **Add service configuration**:
   ```ini
   [Unit]
   Description=Bouncie OAuth Application
   After=network.target
   
   [Service]
   Type=simple
   User=www-data
   WorkingDirectory=/var/www/bouncie-oauth
   ExecStart=/usr/bin/pnpm start
   Restart=always
   RestartSec=10
   Environment=NODE_ENV=production
   EnvironmentFile=/var/www/bouncie-oauth/.env
   
   [Install]
   WantedBy=multi-user.target
   ```

3. **Enable and start the service**:
   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable bouncie-oauth
   sudo systemctl start bouncie-oauth
   sudo systemctl status bouncie-oauth
   ```

### Phase 3: Configure Nginx Reverse Proxy

1. **Create Nginx configuration**:
   ```bash
   sudo nano /etc/nginx/sites-available/bouncie-oauth
   ```

2. **Add Nginx configuration**:
   ```nginx
   server {
       listen 8080;
       server_name bouncie.drivemanagement.com;
   
       # Proxy to Node.js application
       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_cache_bypass $http_upgrade;
       }
   
       # Serve .well-known directory for SSL certificate validation
       location /.well-known/ {
           root /var/www/bouncie-oauth/client/public;
           try_files $uri $uri/ =404;
       }
   }
   ```

3. **Enable the site and reload Nginx**:
   ```bash
   sudo ln -s /etc/nginx/sites-available/bouncie-oauth /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```

### Phase 4: Configure Kubernetes Ingress with SSL

1. **Create Kubernetes namespace**:
   ```bash
   kubectl create namespace bouncie
   ```

2. **Create IngressRoute configuration**:
   ```bash
   cat <<EOF | kubectl apply -f -
   apiVersion: traefik.containo.us/v1alpha1
   kind: IngressRoute
   metadata:
     name: bouncie-oauth
     namespace: bouncie
     annotations:
       cert-manager.io/cluster-issuer: letsencrypt-prod
   spec:
     entryPoints:
       - web
       - websecure
     routes:
       - match: Host(\`bouncie.drivemanagement.com\`)
         kind: Rule
         services:
           - name: nginx-service
             port: 8080
     tls:
       secretName: bouncie-oauth-tls
   EOF
   ```

3. **Create Nginx service for Kubernetes**:
   ```bash
   cat <<EOF | kubectl apply -f -
   apiVersion: v1
   kind: Service
   metadata:
     name: nginx-service
     namespace: bouncie
   spec:
     type: ExternalName
     externalName: localhost
     ports:
       - port: 8080
         targetPort: 8080
   EOF
   ```

4. **Verify SSL certificate provisioning**:
   ```bash
   kubectl get certificate -n bouncie
   kubectl get certificaterequest -n bouncie
   kubectl describe certificate bouncie-oauth-tls -n bouncie
   ```

### Phase 5: Deploy Python Script

1. **Create script directory**:
   ```bash
   sudo mkdir -p /opt/bouncie-vehicle-report
   cd /opt/bouncie-vehicle-report
   ```

2. **Copy Python script from repository**:
   ```bash
   sudo cp /var/www/bouncie-oauth/python-script/vehicle_report.py .
   sudo chmod +x vehicle_report.py
   ```

3. **Create configuration file**:
   ```bash
   sudo nano /opt/bouncie-vehicle-report/.env
   ```
   
   Add the same Bouncie credentials:
   ```env
   BOUNCIE_CLIENT_ID=your_client_id_here
   BOUNCIE_CLIENT_SECRET=your_client_secret_here
   ```

4. **Test the script**:
   ```bash
   cd /opt/bouncie-vehicle-report
   python3 vehicle_report.py
   ```

5. **Optional: Set up cron job for automated reports**:
   ```bash
   sudo crontab -e
   ```
   
   Add a line for daily reports at 8 AM:
   ```cron
   0 8 * * * cd /opt/bouncie-vehicle-report && python3 vehicle_report.py >> /var/log/bouncie-report.log 2>&1
   ```

## Verification Steps

### 1. Test HTTP Access
```bash
curl http://bouncie.drivemanagement.com
```
Expected: HTML response with "Bouncie OAuth Callback" page

### 2. Test HTTPS Access
```bash
curl https://bouncie.drivemanagement.com
```
Expected: Same HTML response with valid SSL certificate

### 3. Test OAuth Flow
1. Visit https://bouncie.drivemanagement.com in a browser
2. Click "Sign In" button
3. Authenticate with Bouncie credentials
4. Verify redirect back to application
5. Confirm vehicle list displays with location data

### 4. Test Python Script
```bash
cd /opt/bouncie-vehicle-report
python3 vehicle_report.py
```
Expected: Console output showing vehicle names, last movement times, and current locations

## Troubleshooting

### Application Not Starting
```bash
# Check service status
sudo systemctl status bouncie-oauth

# View logs
sudo journalctl -u bouncie-oauth -n 50 -f

# Check if port 3000 is in use
sudo netstat -tlnp | grep 3000
```

### SSL Certificate Issues
```bash
# Check cert-manager logs
kubectl logs -n cert-manager deployment/cert-manager --tail=100

# Check certificate status
kubectl describe certificate bouncie-oauth-tls -n bouncie

# Check Traefik logs
kubectl logs -n kube-system deployment/traefik --tail=100
```

### Nginx Issues
```bash
# Test configuration
sudo nginx -t

# Check error logs
sudo tail -f /var/log/nginx/error.log

# Verify Nginx is listening on port 8080
sudo netstat -tlnp | grep 8080
```

### Database Connection Issues
```bash
# Test database connection
mysql -h host -u user -p database

# Check application logs for database errors
sudo journalctl -u bouncie-oauth | grep -i database
```

## Important Notes

1. **Bouncie Developer Portal Configuration**: Ensure the redirect URI in your Bouncie OAuth application is set to `https://bouncie.drivemanagement.com/callback` (HTTPS, not HTTP)

2. **Firewall Configuration**: Ensure ports 80 and 443 are open on the server firewall for Traefik to receive incoming traffic

3. **DNS Propagation**: The DNS A record for bouncie.drivemanagement.com → 198.91.25.229 should already be configured and propagated

4. **SSL Certificate**: cert-manager will automatically provision and renew Let's Encrypt SSL certificates. This process can take 1-5 minutes on first deployment

5. **Environment Variables**: Never commit the `.env` file to version control. Keep credentials secure

6. **Database Schema**: The application automatically creates the necessary database tables on first run using Drizzle ORM migrations

## Application Features

### Web Application
- **OAuth 2.0 Authentication**: Secure authentication flow with Bouncie API
- **Vehicle Dashboard**: Displays all vehicles in the authenticated account
- **Real-time Location**: Shows current GPS coordinates for each vehicle
- **Last Movement Tracking**: Displays the last time each vehicle moved
- **Responsive Design**: Works on desktop and mobile devices
- **Session Management**: Secure JWT-based session handling

### Python Script
- **Standalone Operation**: Runs independently without web server
- **Same Data Access**: Uses the same Bouncie API to fetch vehicle information
- **Console Output**: Prints formatted vehicle reports to stdout
- **Cron-Compatible**: Can be scheduled for automated reporting
- **Logging Support**: Can redirect output to log files for record-keeping

## Technology Stack

### Frontend
- React 19
- TypeScript
- Tailwind CSS 4
- Wouter (routing)
- tRPC client

### Backend
- Node.js v20
- Express 4
- tRPC 11
- Drizzle ORM
- MySQL/TiDB database

### Infrastructure
- Kubernetes (K3s)
- Traefik ingress controller
- Nginx reverse proxy
- cert-manager (Let's Encrypt)
- systemd service management

### Python Script
- Python 3
- Requests library
- OAuth 2.0 client credentials flow

## Security Considerations

1. **Environment Variables**: All sensitive credentials are stored in `.env` files, not in code
2. **HTTPS Only**: Production deployment enforces HTTPS for all traffic
3. **OAuth 2.0**: Industry-standard authentication protocol
4. **JWT Sessions**: Secure session token management
5. **Database Security**: Credentials stored encrypted in database
6. **Server Hardening**: Follow Ubuntu security best practices for the production server

## Support and Maintenance

### Updating the Application
```bash
cd /var/www/bouncie-oauth
sudo git pull origin main
pnpm install
pnpm build
sudo systemctl restart bouncie-oauth
```

### Monitoring
```bash
# Check application status
sudo systemctl status bouncie-oauth

# View real-time logs
sudo journalctl -u bouncie-oauth -f

# Check resource usage
htop
```

### Backup
```bash
# Backup database
mysqldump -h host -u user -p database > bouncie_backup_$(date +%Y%m%d).sql

# Backup application files
sudo tar -czf bouncie-oauth-backup-$(date +%Y%m%d).tar.gz /var/www/bouncie-oauth
```

## Expected Timeline

- **Phase 1** (Clone and Configure): 15-20 minutes
- **Phase 2** (Systemd Service): 5-10 minutes
- **Phase 3** (Nginx Configuration): 10-15 minutes
- **Phase 4** (Kubernetes Ingress): 10-15 minutes
- **Phase 5** (Python Script): 5-10 minutes
- **SSL Certificate Provisioning**: 1-5 minutes (automatic)
- **Testing and Verification**: 10-15 minutes

**Total Estimated Time**: 60-90 minutes

## Success Criteria

The deployment is successful when:

1. ✅ The web application is accessible at https://bouncie.drivemanagement.com
2. ✅ SSL certificate is valid and automatically provisioned
3. ✅ OAuth authentication flow completes successfully
4. ✅ Vehicle dashboard displays all vehicles with location data
5. ✅ Python script runs successfully and outputs vehicle reports
6. ✅ Systemd service starts automatically on server reboot
7. ✅ No errors in application or system logs

## Contact Information

For issues or questions related to:
- **Bouncie API**: Contact Bouncie Developer Support
- **Server Access**: Contact server administrator
- **Application Code**: Review GitHub repository issues or documentation

---

**Document Version**: 1.0  
**Last Updated**: November 3, 2025  
**Repository**: https://github.com/daviderichammer/bouncie-oauth
