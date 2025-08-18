# 🛤️ Railway Deployment Guide

## 🚀 Quick Deploy (2 minutes)

### **Option 1: Automatic Script**
```bash
# Run the deployment script
./deploy-railway.sh
```

### **Option 2: Manual Steps**
```bash
# 1. Login to Railway (opens browser)
railway login

# 2. Initialize project
railway init

# 3. Deploy
railway up
```

---

## 📋 What Happens During Deployment

1. **Railway detects** your Node.js project
2. **Installs dependencies** with `npm install`
3. **Builds frontend** with `npm run build`
4. **Starts server** with `npm start`
5. **Provides HTTPS URL** like `https://your-app-name.up.railway.app`

---

## 🔧 Environment Variables (Optional)

In Railway dashboard, you can set:

| Variable | Value | Description |
|----------|-------|-------------|
| `NODE_ENV` | `production` | Auto-set by Railway |
| `PORT` | `3001` | Auto-set by Railway |
| `JWT_SECRET` | `your-secret-key` | For production security |

---

## 🎯 After Deployment

### ✅ **Your CRM will be live at:**
- **URL:** `https://your-app-name.up.railway.app`
- **API:** `https://your-app-name.up.railway.app/api`
- **Health:** `https://your-app-name.up.railway.app/api/health`

### 🔐 **Login Credentials:**
- **Email:** `admin@websalescrm.com`
- **Password:** `admin123`

---

## 🚨 Important Notes

### **Data Persistence**
- Currently uses JSON file storage
- Data persists across deployments
- For high-traffic, consider PostgreSQL

### **Custom Domain (Optional)**
1. Go to Railway dashboard
2. Click your project → Settings
3. Add custom domain
4. Update DNS records

### **Environment Variables**
- Set `JWT_SECRET` for production security
- Railway auto-sets `NODE_ENV=production`

---

## 🔄 Updates & Redeployment

```bash
# After making changes
git add .
git commit -m "Update CRM"
railway up
```

Or use automatic deployments by connecting your GitHub repo.

---

## 💰 Pricing

- **Free Tier:** $5 credit monthly (sufficient for small apps)
- **Pro Plan:** $20/month for production apps
- **No hidden fees** - pay only for usage

---

## 🆘 Troubleshooting

### **Build Fails**
```bash
# Test build locally first
npm run build
npm start
```

### **App Won't Start**
- Check Railway logs in dashboard
- Verify `npm start` works locally

### **Domain Issues**
- Check Railway dashboard for correct URL
- Wait 2-3 minutes for deployment to complete

---

## 🎉 You're Live!

Your Website Sales CRM is now deployed and accessible worldwide! 

**Next Steps:**
1. ✅ Test all functionality on live URL
2. ✅ Set production JWT secret
3. ✅ Add custom domain (optional)
4. ✅ Set up monitoring/alerts
5. ✅ Scale database if needed

---

**Need help?** Railway has excellent documentation at [docs.railway.app](https://docs.railway.app)