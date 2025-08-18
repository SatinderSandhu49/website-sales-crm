# 🚀 Deployment Guide

## Quick Deploy Options

### 1. Railway (Recommended - Easiest)

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Deploy
railway init
railway up
```

**Railway will:**
- Auto-detect Node.js
- Run `npm run build` 
- Start with `npm start`
- Provide HTTPS domain
- Handle environment variables

**Cost:** Free tier available

---

### 2. Render

1. **Connect GitHub repo** to [Render Dashboard](https://render.com)
2. **Create Web Service** with these settings:
   - **Build Command:** `npm run build`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. **Deploy automatically**

**Cost:** Free tier available

---

### 3. DigitalOcean App Platform

1. **Connect GitHub** to [DigitalOcean Apps](https://cloud.digitalocean.com/apps)
2. **Auto-detected settings:**
   - Build: `npm run build`
   - Run: `npm start`
3. **Deploy**

**Cost:** $5/month minimum

---

### 4. Docker Deployment

```bash
# Build image
docker build -t website-sales-crm .

# Run container
docker run -p 3001:3001 website-sales-crm
```

Deploy to: **Railway**, **Render**, **DigitalOcean**, **AWS**, **Google Cloud**

---

## 🔧 Production Build

```bash
# Build frontend
npm run build

# Start production server
npm start
```

## 🌐 Access Your App

After deployment, your CRM will be available at:
- Frontend: `https://your-domain.com`
- API: `https://your-domain.com/api`
- Health Check: `https://your-domain.com/api/health`

## 📝 Default Login

- **Email:** admin@websalescrm.com
- **Password:** admin123

## 🔐 Environment Variables

For production, set these environment variables:

```bash
NODE_ENV=production
PORT=3001
JWT_SECRET=your-secure-secret-key-here
```

## 🗄️ Database

Currently uses JSON file storage. For production scale, consider:
- **PostgreSQL** (recommended)
- **MongoDB**
- **MySQL**

## 📊 Monitoring

- Health endpoint: `/api/health`
- Logs available in hosting platform dashboards
- Set up monitoring alerts for uptime

---

## 🎯 Next Steps After Deployment

1. **Custom Domain** - Point your domain to the hosting service
2. **SSL Certificate** - Usually included by hosting providers
3. **Environment Variables** - Set production JWT secret
4. **Database Migration** - Move to production database
5. **Monitoring** - Set up uptime monitoring
6. **Backups** - Regular data backups

Choose Railway for the easiest deployment experience!