# Bouncie OAuth Integration

A complete vehicle tracking integration for the Bouncie API, consisting of a web application with OAuth 2.0 authentication and a standalone Python reporting script.

## 🚗 Features

### Web Application
- **OAuth 2.0 Authentication** - Secure integration with Bouncie API
- **Vehicle Dashboard** - View all vehicles in your Bouncie account
- **Real-time Location** - Display current GPS coordinates for each vehicle
- **Last Movement Tracking** - See when each vehicle last moved
- **Responsive Design** - Works on desktop and mobile devices
- **Secure Sessions** - JWT-based authentication and session management

### Python Script
- **Standalone Reporting** - Generate vehicle reports from command line
- **Cron-Compatible** - Schedule automated reports
- **Same Data Access** - Uses Bouncie API to fetch vehicle information
- **Console Output** - Formatted vehicle reports with location data

## 🏗️ Architecture

```
Internet → Traefik (80/443) → Nginx (8080) → Node.js App (3000)
```

**Technology Stack:**
- Frontend: React 19, TypeScript, Tailwind CSS 4, tRPC
- Backend: Node.js v20, Express 4, tRPC 11, Drizzle ORM
- Database: MySQL/TiDB
- Infrastructure: Kubernetes (K3s), Traefik, Nginx, cert-manager
- Python: Python 3 with OAuth 2.0 client

## 📋 Prerequisites

- Ubuntu server with systemd
- Node.js v20 or higher
- pnpm package manager
- MySQL/TiDB database
- Kubernetes cluster with Traefik ingress controller
- Nginx web server
- cert-manager for SSL certificates
- Python 3 (for standalone script)

## 🚀 Quick Start

### For AI Assistants

If you're an AI assistant tasked with deploying this project, start here:

**Read**: [`AI_DEPLOYMENT_PROMPT.md`](./AI_DEPLOYMENT_PROMPT.md) - Concise deployment instructions for AI assistants

### For Human Administrators

**Read**: [`DEPLOYMENT_PROMPT.md`](./DEPLOYMENT_PROMPT.md) - Comprehensive deployment guide with detailed steps

## 📁 Project Structure

```
bouncie-oauth/
├── client/                 # React frontend application
│   ├── src/
│   │   ├── pages/         # Page components
│   │   ├── components/    # Reusable UI components
│   │   └── lib/           # tRPC client and utilities
│   └── public/            # Static assets
├── server/                # Express backend with tRPC
│   ├── routers.ts         # tRPC API routes
│   ├── db.ts              # Database queries
│   └── _core/             # Core framework code
├── drizzle/               # Database schema and migrations
│   └── schema.ts          # Table definitions
├── python-script/         # Standalone Python reporting script
│   └── vehicle_report.py  # Command-line vehicle report generator
├── shared/                # Shared types and constants
└── package.json           # Dependencies and build scripts
```

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the project root with the following variables (never commit this file):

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

### Bouncie Developer Portal

1. Create an OAuth application at [Bouncie Developer Portal](https://developer.bouncie.dev/)
2. Set the redirect URI to: `https://bouncie.drivemanagement.com/callback`
3. Copy the Client ID and Client Secret to your `.env` file

## 📦 Installation

```bash
# Clone the repository
git clone https://github.com/daviderichammer/bouncie-oauth.git
cd bouncie-oauth

# Install dependencies
pnpm install

# Initialize database schema
pnpm db:push

# Build the application
pnpm build

# Start the production server
pnpm start
```

## 🐍 Python Script Usage

```bash
# Navigate to script directory
cd python-script

# Create environment file with Bouncie credentials
# Add BOUNCIE_CLIENT_ID and BOUNCIE_CLIENT_SECRET

# Run the script
python3 vehicle_report.py
```

### Schedule with Cron

```bash
# Edit crontab
crontab -e

# Add daily report at 8 AM
0 8 * * * cd /opt/bouncie-vehicle-report && python3 vehicle_report.py >> /var/log/bouncie-report.log 2>&1
```

## 🔒 Security

- All sensitive credentials stored in `.env` files (not committed to git)
- HTTPS enforced for production deployment
- OAuth 2.0 industry-standard authentication
- JWT-based secure session management
- Database credentials encrypted in storage
- cert-manager automatic SSL certificate provisioning

## 🧪 Testing

### Test the Web Application

```bash
# Start development server
pnpm dev

# Visit http://localhost:3000
# Click "Sign In" and authenticate with Bouncie
# Verify vehicle dashboard displays correctly
```

### Test the Python Script

```bash
cd python-script
python3 vehicle_report.py
```

Expected output:
```
Vehicle: 2020 Honda Civic
Last Movement: 2025-11-03 14:30:22
Location: 40.7128° N, 74.0060° W
---
Vehicle: 2019 Toyota Camry
Last Movement: 2025-11-03 12:15:45
Location: 34.0522° N, 118.2437° W
```

## 🐛 Troubleshooting

### Application Won't Start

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
# Check certificate status
kubectl get certificate -n bouncie
kubectl describe certificate bouncie-oauth-tls -n bouncie

# Check cert-manager logs
kubectl logs -n cert-manager deployment/cert-manager --tail=100
```

### OAuth Callback Fails

1. Verify redirect URI in Bouncie Developer Portal matches exactly: `https://bouncie.drivemanagement.com/callback`
2. Check that HTTPS is working (not HTTP)
3. Verify `BOUNCIE_CLIENT_ID` and `BOUNCIE_CLIENT_SECRET` are correct
4. Check application logs for OAuth errors

## 📊 Database Schema

The application uses the following database tables:

**users** - User authentication and profile
- `id` - Auto-increment primary key
- `openId` - Manus OAuth identifier
- `name`, `email`, `loginMethod` - User profile data
- `role` - User role (admin/user)
- `createdAt`, `updatedAt`, `lastSignedIn` - Timestamps

**bouncie_tokens** - OAuth access tokens
- `id` - Auto-increment primary key
- `userId` - Foreign key to users table
- `accessToken` - Bouncie API access token
- `refreshToken` - Token for refreshing access
- `expiresAt` - Token expiration timestamp
- `createdAt`, `updatedAt` - Timestamps

## 🔄 Updating

```bash
# Pull latest changes
git pull origin main

# Install new dependencies
pnpm install

# Rebuild application
pnpm build

# Restart service
sudo systemctl restart bouncie-oauth
```

## 📝 Development

### Available Scripts

```bash
pnpm dev          # Start development server
pnpm build        # Build for production
pnpm start        # Start production server
pnpm db:push      # Push database schema changes
pnpm db:studio    # Open Drizzle Studio (database GUI)
```

### Adding Features

1. Update database schema in `drizzle/schema.ts`
2. Run `pnpm db:push` to apply changes
3. Add database queries in `server/db.ts`
4. Create tRPC procedures in `server/routers.ts`
5. Build UI components in `client/src/pages/` and `client/src/components/`
6. Use tRPC hooks in React components: `trpc.feature.useQuery()`

## 🌐 Production Deployment

**Live Site**: https://bouncie.drivemanagement.com

The application is deployed with:
- Automatic SSL certificate provisioning via cert-manager
- Kubernetes ingress routing through Traefik
- Nginx reverse proxy for static assets and API
- systemd service for process management
- Automatic restarts on failure

## 📄 License

This project is proprietary software developed for Bouncie vehicle tracking integration.

## 🤝 Support

For issues or questions:
- **Bouncie API**: Contact Bouncie Developer Support
- **Deployment**: Review `DEPLOYMENT_PROMPT.md`
- **Code Issues**: Open a GitHub issue

## 📚 Additional Documentation

- [`DEPLOYMENT_PROMPT.md`](./DEPLOYMENT_PROMPT.md) - Complete deployment guide
- [`AI_DEPLOYMENT_PROMPT.md`](./AI_DEPLOYMENT_PROMPT.md) - AI assistant deployment instructions
- [`todo.md`](./todo.md) - Development task tracking

---

**Version**: 1.0  
**Last Updated**: November 3, 2025  
**Status**: Production Ready ✅
