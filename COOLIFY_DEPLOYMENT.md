# Coolify Deployment Guide

## Docker Configuration

This project is configured for deployment on Coolify using Docker.

## Files Created

1. **Dockerfile** - Docker configuration for the Next.js app
2. **.dockerignore** - Files to exclude from Docker build
3. **package.json** - Updated dev script to bind to 0.0.0.0

## Coolify Setup Instructions

### 1. Connect Your Repository
- In Coolify, create a new application
- Connect your Git repository: `360_wealth_admin`
- Select the branch you want to deploy (usually `main`)

### 2. Configure Build Settings
- **Build Pack**: Docker
- **Dockerfile Path**: `Dockerfile` (or leave default)
- **Port**: `3000`
- **Command**: Leave default (uses CMD from Dockerfile)

### 3. Environment Variables
Add these environment variables in Coolify:

**Required:**
```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

**Optional (for PWN features):**
```
TENANT_ID=your_tenant_id
CLIENT_ID=your_client_id
CLIENT_SECRET=your_client_secret
SHAREPOINT_SITE_ID=your_sharepoint_site_id
```

### 4. Deploy
- Click "Deploy" in Coolify
- The build will:
  1. Install dependencies (`npm ci`)
  2. Copy all files
  3. Start the dev server on port 3000
  4. Bind to 0.0.0.0 (accessible from outside container)

## Docker Details

### Base Image
- `node:20-alpine` - Lightweight Node.js 20 image

### Port
- Exposes port `3000` (Next.js default dev port)

### Command
- Runs `npm run dev` which starts Next.js in development mode
- Binds to `0.0.0.0` to make it accessible from outside the container

### Environment
- `NODE_ENV=development` - Runs in development mode

## Notes

- The app runs in **development mode** (`npm run dev`)
- For production, you might want to:
  1. Change Dockerfile to build and use `npm run build` + `npm start`
  2. Set `NODE_ENV=production`
  3. Use a production-optimized base image

## Troubleshooting

### Port Issues
- Make sure port 3000 is exposed and accessible
- Check Coolify port mapping settings

### Build Failures
- Check that all environment variables are set
- Verify Node.js version compatibility
- Check build logs in Coolify

### Connection Issues
- Ensure `0.0.0.0` binding is working (already configured)
- Check firewall/network settings in Coolify

## Production Considerations

For production deployment, consider:
1. Using `npm run build` instead of `npm run dev`
2. Setting `NODE_ENV=production`
3. Using a reverse proxy (Nginx) in front
4. Enabling caching and optimization
5. Using a production-ready Node.js image







