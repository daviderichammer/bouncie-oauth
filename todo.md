# Bouncie OAuth Callback - TODO

## Features to Implement

- [x] OAuth callback page to receive authorization code from Bouncie
- [x] Store access tokens in database for authenticated users
- [x] Display current authorization status
- [x] Provide vehicle report generation interface
- [x] Show list of vehicles with last movement and location data

## Issues to Fix

- [x] Fix OAuth callback infinite loop issue
- [ ] Deploy web application to Slicie Ubuntu server
- [ ] Set up proper domain for production use
- [ ] Update Bouncie redirect URL to production domain

## Deployment Tasks

- [x] Create A record for bouncie.drivemanagement.com in GoDaddy
- [x] Build production version of web application
- [x] Deploy web application to Slicie server
- [x] Configure nginx on Slicie server
- [ ] Set up SSL certificate for bouncie.drivemanagement.com (hit rate limit, retry after 22:08 UTC)
- [x] Debug nginx routing issue (domain shows wrong app)
- [ ] Update Bouncie redirect URL to production domain

## Kubernetes Ingress Setup

- [ ] Investigate existing Kubernetes ingress configuration
- [ ] Create Kubernetes ingress route for bouncie.drivemanagement.com
- [ ] Deploy ingress configuration
- [ ] Test domain routing through K8s ingress
- [ ] Configure SSL/TLS certificate

## Routing Issues to Fix

- [x] Debug why .well-known path returns 403
- [x] Fix nginx configuration to properly serve Let's Encrypt challenges
- [x] Fix Traefik routing to allow bouncie.drivemanagement.com
- [x] Configure K8s ingress with cert-manager for SSL
- [ ] Verify SSL certificate is issued by cert-manager

## K8s Cleanup

- [ ] Check running pods and services
- [ ] Scale down unnecessary deployments
- [ ] Verify only Traefik and bouncie ingress are active
