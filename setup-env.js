const fs = require('fs');
const path = require('path');

const envContent = `# Database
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
`;

const envPath = path.join(__dirname, '.env.local');

try {
  fs.writeFileSync(envPath, envContent);
  console.log('✅ .env.local file created successfully!');
  console.log('📁 Location:', envPath);
  console.log('🚀 You can now run: npm run dev');
} catch (error) {
  console.error('❌ Error creating .env.local file:', error.message);
  console.log('\n📝 Please create .env.local manually with the following content:');
  console.log(envContent);
}

