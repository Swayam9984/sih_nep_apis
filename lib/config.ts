// Environment configuration with fallbacks
export const config = {
  // Database
  mongodb: {
    uri: process.env.MONGODB_URI || 'mongodb+srv://swayam121july_db_user:swayamalumini@cluster0.3qdkhrp.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0',
  },
  
  // JWT
  jwt: {
    secret: process.env.JWT_SECRET || 'OfmtDi4gF4t6sBgp4yrjNB8wQearfcQI',
    expire: process.env.JWT_EXPIRE || '7d',
  },
  
  // Email
  email: {
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT || '587'),
    user: process.env.EMAIL_USER || 'swayam121july@gmail.com',
    pass: process.env.EMAIL_PASS || 'kmev nfbd uljm ptxv',
  },
  
  // NextAuth
  nextauth: {
    url: process.env.NEXTAUTH_URL || 'http://localhost:3000',
    secret: process.env.NEXTAUTH_SECRET || 'cQnu6Lm1uAjmkv74lPFXsNcCWrEV29Mx',
  },
  
  // API
  api: {
    baseUrl: process.env.API_BASE_URL || 'http://localhost:3000',
  },
};

export default config;
