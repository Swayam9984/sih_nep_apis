# AI Timetable Generator - Vercel Deployment Script (PowerShell)
Write-Host "🚀 Starting Vercel deployment process..." -ForegroundColor Green

# Check if Vercel CLI is installed
try {
    $vercelVersion = vercel --version 2>$null
    Write-Host "✅ Vercel CLI is installed: $vercelVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Vercel CLI is not installed. Installing now..." -ForegroundColor Red
    npm install -g vercel
}

# Check if user is logged in to Vercel
try {
    $user = vercel whoami 2>$null
    Write-Host "✅ Logged in as: $user" -ForegroundColor Green
} catch {
    Write-Host "🔐 Please login to Vercel first:" -ForegroundColor Yellow
    vercel login
}

# Build the project
Write-Host "🔨 Building the project..." -ForegroundColor Blue
npm run build

# Deploy to Vercel
Write-Host "🚀 Deploying to Vercel..." -ForegroundColor Blue
vercel --prod

Write-Host "✅ Deployment complete!" -ForegroundColor Green
Write-Host "📝 Don't forget to:" -ForegroundColor Yellow
Write-Host "   1. Set environment variables in Vercel dashboard" -ForegroundColor White
Write-Host "   2. Update MongoDB Atlas IP whitelist" -ForegroundColor White
Write-Host "   3. Test your deployed application" -ForegroundColor White
Write-Host ""
Write-Host "🔗 Your app will be available at the URL shown above" -ForegroundColor Cyan
