# Deployment Guide

This guide will help you deploy your sensor monitoring dashboard to various cloud platforms.

## Prerequisites

- GitHub account
- Cloud platform account (Railway, Render, or Heroku)

## Quick Deploy Options

### Option 1: Railway (Recommended - Free Tier Available)

1. **Create Railway Account**: Go to [railway.app](https://railway.app) and sign up
2. **Connect GitHub**: Link your GitHub account
3. **Deploy from GitHub**:
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Choose your repository
   - Railway will automatically detect Node.js and deploy

4. **Add Database**:
   - In your Railway project, click "New" → "Database" → "MySQL"
   - Railway will automatically set environment variables

5. **Set Environment Variables** (if needed):
   - Go to your service settings
   - Add any custom environment variables from `env.example`

### Option 2: Render

1. **Create Render Account**: Go to [render.com](https://render.com) and sign up
2. **Connect GitHub**: Link your GitHub account
3. **Create New Web Service**:
   - Click "New" → "Web Service"
   - Connect your GitHub repository
   - Use these settings:
     - **Build Command**: `npm install`
     - **Start Command**: `npm start`
     - **Environment**: `Node`

4. **Add Database**:
   - Click "New" → "PostgreSQL" (or MySQL if available)
   - Render will provide connection details

### Option 3: Heroku

1. **Install Heroku CLI**: Download from [heroku.com](https://heroku.com)
2. **Login and Create App**:
   ```bash
   heroku login
   heroku create your-app-name
   ```

3. **Add Database**:
   ```bash
   heroku addons:create jawsdb:kitefin
   ```

4. **Deploy**:
   ```bash
   git add .
   git commit -m "Initial deployment"
   git push heroku main
   ```

## Environment Variables

The following environment variables will be automatically set by the cloud platforms:

- `PORT` - Automatically set by the platform
- `DB_HOST` - Database host (from addon)
- `DB_USER` - Database username (from addon)
- `DB_PASSWORD` - Database password (from addon)
- `DB_NAME` - Database name (from addon)

You may need to manually set:
- `SESSION_SECRET` - A random string for session security

## Database Setup

The application will automatically create the required tables when it starts up for the first time. The default admin credentials are:
- Username: `admin`
- Password: `admin123`

**Important**: Change these credentials after first login!

## Accessing Your Deployed App

After deployment, you'll receive a URL like:
- Railway: `https://your-app-name.railway.app`
- Render: `https://your-app-name.onrender.com`
- Heroku: `https://your-app-name.herokuapp.com`

## Troubleshooting

### Common Issues:

1. **Build Failures**: Make sure all dependencies are in `package.json`
2. **Database Connection**: Verify database credentials are set correctly
3. **Port Issues**: The app should use `process.env.PORT` (already configured)

### Logs:
- Railway: View logs in the Railway dashboard
- Render: Check the "Logs" tab in your service
- Heroku: Use `heroku logs --tail`

## Security Notes

- Change default admin password immediately
- Consider using a stronger SESSION_SECRET
- Enable HTTPS (usually automatic on these platforms)
- Consider implementing rate limiting for production use
