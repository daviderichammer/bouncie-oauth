# AI Assistant Deployment Prompt - Bouncie OAuth Integration

## Quick Context

I need you to deploy a Bouncie vehicle tracking integration to a production server. The code is already written and available in a GitHub repository. This is a fresh deployment to an existing server infrastructure.

## What This Project Does

**Web Application**: React/Node.js app with OAuth 2.0 that shows vehicle reports (last movement time and GPS location) for all vehicles in a Bouncie account.

**Python Script**: Standalone command-line script that generates the same vehicle reports, can be run via cron.

## Repository

**GitHub**: https://github.com/daviderichammer/bouncie-oauth

Clone this repository and review the code structure before starting deployment.

## Server Information

- **IP**: 198.91.25.229 (Slicie server)
- **Domain**: bouncie.drivemanagement.com (DNS already configured)
- **OS**: Ubuntu with systemd
- **Existing Stack**: K3s, Traefik ingress (ports 80/443), Nginx, cert-manager, Node.js v20

**Architecture**: Internet → Traefik → Nginx (port 8080) → Node.js App (port 3000)

## Credentials You'll Need to Ask Me For

1. **Bouncie API Credentials**:
   - Client ID
   - Client Secret
   - Note: Redirect URI must be `https://bouncie.drivemanagement.com/callback`

2. **Server SSH Access**:
   - Username for 198.91.25.229
   - Password or SSH key

3. **Database Connection String** (MySQL/TiDB format)

## Deployment Tasks

### 1. Application Deployment
- Clone repo to `/var/www/bouncie-oauth`
- Install dependencies with `pnpm install`
- Create `.env` file with Bouncie credentials, database URL, and JWT secret
- Run `pnpm db:push` to initialize database schema
- Build with `pnpm build`

### 2. Systemd Service
- Create `/etc/systemd/system/bouncie-oauth.service`
- Configure to run the Node.js app on port 3000
- Enable and start the service

### 3. Nginx Configuration
- Create `/etc/nginx/sites-available/bouncie-oauth`
- Configure reverse proxy from port 8080 to localhost:3000
- Add `.well-known` location for SSL certificate validation
- Enable site and reload Nginx

### 4. Kubernetes Ingress with SSL
- Create `bouncie` namespace
- Create IngressRoute with Traefik pointing to Nginx on port 8080
- Add cert-manager annotation: `cert-manager.io/cluster-issuer: letsencrypt-prod`
- Create Service pointing to localhost:8080
- Verify SSL certificate provisioning (should be automatic)

### 5. Python Script Deployment
- Copy script to `/opt/bouncie-vehicle-report/`
- Create `.env` with Bouncie credentials
- Test script execution
- Optionally set up cron job for automated reports

## Success Criteria

- ✅ https://bouncie.drivemanagement.com loads with valid SSL
- ✅ OAuth flow completes successfully
- ✅ Vehicle dashboard shows location data
- ✅ Python script outputs vehicle reports
- ✅ Service auto-starts on reboot

## Important Notes

1. **HTTPS Required**: Bouncie OAuth requires HTTPS redirect URI
2. **cert-manager**: SSL certificates provision automatically (1-5 minutes)
3. **Traefik Routing**: The IngressRoute whitelists the domain in Traefik
4. **Environment Variables**: Never commit `.env` to git

## Troubleshooting Commands

```bash
# Check service status
sudo systemctl status bouncie-oauth
sudo journalctl -u bouncie-oauth -n 50 -f

# Check SSL certificate
kubectl get certificate -n bouncie
kubectl describe certificate bouncie-oauth-tls -n bouncie

# Check Nginx
sudo nginx -t
sudo tail -f /var/log/nginx/error.log

# Test connectivity
curl http://bouncie.drivemanagement.com
curl https://bouncie.drivemanagement.com
```

## What to Do

1. **Review the full deployment guide** in the repository's `DEPLOYMENT_PROMPT.md`
2. **Ask me for the required credentials** listed above
3. **SSH into the server** and begin deployment following the phases
4. **Verify each phase** before moving to the next
5. **Test the complete OAuth flow** once deployment is complete

## Expected Timeline

Total deployment: 60-90 minutes including SSL certificate provisioning.

## Repository Structure

```
bouncie-oauth/
├── client/              # React frontend
├── server/              # Express backend with tRPC
├── drizzle/             # Database schema
├── python-script/       # Standalone Python script
├── shared/              # Shared types and constants
└── package.json         # Dependencies and scripts
```

---

**Start by asking me for the credentials, then proceed with deployment step-by-step.**
