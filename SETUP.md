# 🚀 Quick Setup Guide

## Environment Configuration Fix

The error you're seeing is because Next.js can't find the environment variables. Here are **3 ways** to fix this:

### Method 1: Create .env.local file (Recommended)

Create a file named `.env.local` in your project root with this content:

```env
# Database
MONGODB_URI=mongodb+srv://swayam121july_db_user:swayamalumini@cluster0.3qdkhrp.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0

# JWT Configuration
JWT_SECRET=OfmtDi4gF4t6sBgp4yrjNB8wQearfcQI
JWT_EXPIRE=7d

# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=swayam121july@gmail.com
EMAIL_PASS=kmev nfbd uljm ptxv

# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=cQnu6Lm1uAjmkv74lPFXsNcCWrEV29Mx

# API Configuration
API_BASE_URL=http://localhost:3000
```

### Method 2: Use the setup script

Run this command in your terminal:

```bash
node setup-env.js
```

### Method 3: Manual setup

1. Copy the content from `config.env` to `.env.local`
2. Make sure `.env.local` is in the project root (same level as `package.json`)

## 🏃‍♂️ Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create environment file:**
   ```bash
   # Option A: Use the setup script
   node setup-env.js
   
   # Option B: Create manually
   cp config.env .env.local
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Access the application:**
   - Frontend: http://localhost:3000
   - API Base: http://localhost:3000/api

## 🔧 Troubleshooting

### If you still get the MongoDB error:

1. **Check file location:** Make sure `.env.local` is in the project root
2. **Restart the server:** Stop (`Ctrl+C`) and run `npm run dev` again
3. **Check file permissions:** Ensure the file is readable

### If you get JWT errors:

The JWT configuration now has fallbacks, so it should work even without environment variables.

### If you get import errors:

Make sure all dependencies are installed:
```bash
npm install
```

## 📁 File Structure

Your project should look like this:
```
project-root/
├── .env.local          ← Create this file
├── config.env          ← Reference file
├── setup-env.js        ← Setup script
├── package.json
├── lib/
│   ├── config.ts       ← Configuration with fallbacks
│   ├── mongodb.ts      ← Updated with fallbacks
│   └── jwt.ts          ← Updated with fallbacks
└── pages/
    └── api/
        └── ...
```

## ✅ Verification

After setup, you should see:
- ✅ Server starts without errors
- ✅ MongoDB connection successful
- ✅ Frontend loads at http://localhost:3000
- ✅ API endpoints respond correctly

## 🎯 Next Steps

1. Register an admin user
2. Test the APIs using the curl commands
3. Upload sample data via CSV
4. Generate your first timetable!

---

**Need help?** The system now has fallback configurations, so it should work even without perfect environment setup! 🚀

