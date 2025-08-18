# 🎨 Render Deployment Guide

## 🆓 **FREE** Deployment (No Credit Card Required!)

### **🚀 Quick Deploy (3 steps)**

### **Step 1: Push to GitHub**
```bash
# If not already a git repo
git init
git add .
git commit -m "Initial CRM deployment"

# Push to GitHub (create repo first on GitHub.com)
git remote add origin https://github.com/yourusername/website-sales-crm.git
git push -u origin main
```

### **Step 2: Connect to Render**
1. Go to **[render.com](https://render.com)**
2. **Sign up** with GitHub (free)
3. Click **"New +"** → **"Web Service"**
4. **Connect your GitHub repo**

### **Step 3: Configure Deployment**
Render will auto-detect your Node.js app, but set these:

| Setting | Value |
|---------|-------|
| **Build Command** | `npm ci && npm run build` |
| **Start Command** | `npm start` |
| **Plan** | **Free** (0$/month) |
| **Health Check Path** | `/api/health` |

Click **"Create Web Service"** and wait 2-3 minutes!

---

## 📋 What You Get (FREE)

✅ **HTTPS Domain**: `https://your-app-name.onrender.com`  
✅ **SSL Certificate**: Automatic  
✅ **Auto-Deploy**: Updates when you push to GitHub  
✅ **750 hours/month**: More than enough for testing  
✅ **No Credit Card**: Required only for paid plans  

---

## 🔧 Environment Variables

In Render dashboard → Environment:

| Variable | Value | Required |
|----------|-------|----------|
| `NODE_ENV` | `production` | Auto-set |
| `JWT_SECRET` | `your-secret-key` | Recommended |

---

## 🎯 After Deployment

### **Your CRM will be live at:**
`https://your-app-name.onrender.com`

### **Login Credentials:**
- **Email:** admin@websalescrm.com
- **Password:** admin123

---

## ⚡ Free Tier Limitations

- **Sleep after 15min** of inactivity (wakes on first request)
- **750 hours/month** (31 days = 744 hours, so basically unlimited)
- **No custom domains** (upgrade to $7/month for custom domain)

**Perfect for development, testing, and small production apps!**

---

## 🔄 Auto-Deploy Setup

Once connected:
1. **Make changes** to your code
2. **Push to GitHub**
3. **Render automatically** rebuilds and deploys

```bash
# Update your app
git add .
git commit -m "Updated CRM features"
git push
# Render auto-deploys in ~2 minutes
```

---

## 🆘 Troubleshooting

### **Build Fails**
- Check build logs in Render dashboard
- Ensure `npm run build` works locally

### **App Won't Start**
- Verify `npm start` works locally
- Check Render logs for errors

### **Slow First Load**
- Free tier apps "sleep" after 15min
- First request wakes it up (takes ~30 seconds)

---

## 💰 Upgrade Options

| Plan | Price | Features |
|------|-------|----------|
| **Free** | $0/month | 750 hours, sleeps after 15min |
| **Starter** | $7/month | Always on, custom domains |
| **Standard** | $25/month | More resources, priority support |

---

## 🎉 You're Live!

Your Website Sales CRM is now deployed for **FREE** on Render!

**Next Steps:**
1. ✅ Test all functionality on live URL
2. ✅ Set JWT_SECRET environment variable
3. ✅ Set up auto-deploy with GitHub
4. ✅ Upgrade to paid plan when ready for production

---

**Questions?** Render has great docs at [render.com/docs](https://render.com/docs)