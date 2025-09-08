# Vercel Deployment Guide for AI Timetable Generator

## Prerequisites
- GitHub account
- Vercel account (free tier available)
- MongoDB Atlas account (already configured)

## Step 1: Prepare Your Repository

1. **Push your code to GitHub:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit for Vercel deployment"
   git branch -M main
   git remote add origin https://github.com/yourusername/ai-timetable-generator.git
   git push -u origin main
   ```

## Step 2: Deploy to Vercel

### Method 1: Using Vercel CLI (Recommended)
1. **Install Vercel CLI:**
   ```bash
   npm i -g vercel
   ```

2. **Login to Vercel:**
   ```bash
   vercel login
   ```

3. **Deploy from your project directory:**
   ```bash
   vercel
   ```

4. **Follow the prompts:**
   - Set up and deploy? `Y`
   - Which scope? (Select your account)
   - Link to existing project? `N`
   - Project name: `ai-timetable-generator` (or your preferred name)
   - Directory: `./` (current directory)
   - Override settings? `N`

### Method 2: Using Vercel Dashboard
1. Go to [vercel.com](https://vercel.com)
2. Click "New Project"
3. Import your GitHub repository
4. Configure project settings

## Step 3: Configure Environment Variables

In your Vercel dashboard, go to Project Settings > Environment Variables and add:

```
MONGODB_URI=mongodb+srv://swayam121july_db_user:swayamalumini@cluster0.3qdkhrp.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
JWT_SECRET=OfmtDi4gF4t6sBgp4yrjNB8wQearfcQI
JWT_EXPIRE=7d
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=swayam121july@gmail.com
EMAIL_PASS=kmev nfbd uljm ptxv
NEXTAUTH_URL=https://your-app-name.vercel.app
NEXTAUTH_SECRET=cQnu6Lm1uAjmkv74lPFXsNcCWrEV29Mx
API_BASE_URL=https://your-app-name.vercel.app
```

**Important:** Replace `your-app-name` with your actual Vercel app URL.

## Step 4: Update MongoDB Atlas Whitelist

1. Go to MongoDB Atlas dashboard
2. Navigate to Network Access
3. Add Vercel's IP ranges or use `0.0.0.0/0` for all IPs (less secure but easier)

## Step 5: Test Your Deployment

1. Visit your Vercel URL: `https://your-app-name.vercel.app`
2. Test the login/register functionality
3. Test API endpoints
4. Check MongoDB connection

## Step 6: Custom Domain (Optional)

1. In Vercel dashboard, go to Domains
2. Add your custom domain
3. Update DNS settings as instructed
4. Update environment variables with new domain

## Troubleshooting

### Common Issues:

1. **Build Failures:**
   - Check TypeScript errors: `npm run lint`
   - Ensure all dependencies are in package.json
   - Check for missing environment variables

2. **API Route Issues:**
   - Verify API routes are in `pages/api/` directory
   - Check function timeout settings in vercel.json
   - Ensure proper error handling

3. **Database Connection Issues:**
   - Verify MongoDB URI is correct
   - Check IP whitelist in MongoDB Atlas
   - Ensure database user has proper permissions

4. **Environment Variables:**
   - Double-check all variables are set in Vercel dashboard
   - Ensure no typos in variable names
   - Redeploy after adding new variables

### Performance Optimization:

1. **Enable Edge Functions** for better performance
2. **Use Vercel Analytics** to monitor performance
3. **Optimize images** using Next.js Image component
4. **Enable compression** in next.config.js

## File Structure for Vercel

```
your-project/
├── pages/
│   ├── api/          # API routes
│   └── index.tsx     # Home page
├── lib/              # Utility functions
├── models/           # Database models
├── .env.local        # Local environment variables
├── vercel.json       # Vercel configuration
├── next.config.js    # Next.js configuration
├── package.json      # Dependencies
└── .gitignore        # Git ignore rules
```

## Security Notes

1. **Never commit sensitive data** to Git
2. **Use environment variables** for all secrets
3. **Enable HTTPS** (automatic with Vercel)
4. **Regularly update dependencies**
5. **Use strong JWT secrets**

## Monitoring and Maintenance

1. **Vercel Analytics:** Monitor performance and errors
2. **MongoDB Atlas:** Monitor database performance
3. **Logs:** Check Vercel function logs for debugging
4. **Updates:** Regularly update dependencies

## Support

- Vercel Documentation: https://vercel.com/docs
- Next.js Documentation: https://nextjs.org/docs
- MongoDB Atlas Documentation: https://docs.atlas.mongodb.com/

---

**Your app will be available at:** `https://your-app-name.vercel.app`

Happy deploying! 🚀
