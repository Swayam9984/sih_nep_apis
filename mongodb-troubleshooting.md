# MongoDB Connection Troubleshooting Guide

## Your Current Connection String
```
mongodb+srv://sih_nep:sihnep@cluster0.3qdkhrp.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
```

## Common Issues and Solutions

### 1. Authentication Failed Error
**Error**: `bad auth : authentication failed`

**Possible Causes**:
- Incorrect username or password
- User doesn't exist in MongoDB Atlas
- User doesn't have proper permissions

**Solutions**:
1. **Verify Credentials in MongoDB Atlas**:
   - Go to [MongoDB Atlas Console](https://cloud.mongodb.com)
   - Navigate to your cluster
   - Go to "Database Access" in the left sidebar
   - Check if user `sih_nep` exists
   - Verify the password is correct

2. **Create New Database User** (if user doesn't exist):
   - In MongoDB Atlas, go to "Database Access"
   - Click "Add New Database User"
   - Choose "Password" authentication
   - Username: `sih_nep`
   - Password: `sihnep` (or generate a secure password)
   - Database User Privileges: "Atlas admin" or "Read and write to any database"

3. **Check User Permissions**:
   - Ensure the user has "Read and write to any database" or "Atlas admin" role
   - For specific database access, add custom role with appropriate permissions

### 2. Network Access Issues
**Error**: `connection timeout` or `network error`

**Solutions**:
1. **Whitelist IP Address**:
   - Go to "Network Access" in MongoDB Atlas
   - Click "Add IP Address"
   - Add your current IP address (or use `0.0.0.0/0` for all IPs - less secure)
   - Click "Confirm"

2. **Check Firewall Settings**:
   - Ensure your local firewall allows outbound connections on port 27017

### 3. Connection String Format
**Verify your connection string format**:
```
mongodb+srv://<username>:<password>@<cluster-url>/<database>?<options>
```

**Your current format**:
```
mongodb+srv://sih_nep:sihnep@cluster0.3qdkhrp.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
```

**Missing database name** - try adding a database name:
```
mongodb+srv://sih_nep:sihnep@cluster0.3qdkhrp.mongodb.net/your_database_name?retryWrites=true&w=majority&appName=Cluster0
```

## Testing Steps

### Step 1: Test with MongoDB Compass
1. Download [MongoDB Compass](https://www.mongodb.com/products/compass)
2. Use your connection string to connect
3. This will help identify if the issue is with credentials or network

### Step 2: Test with MongoDB Shell
```bash
mongosh "mongodb+srv://sih_nep:sihnep@cluster0.3qdkhrp.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0"
```

### Step 3: Test with Node.js
Use the test script provided in `test-mongodb-connection.js`

## Alternative Connection Strings to Try

1. **With database name**:
```
mongodb+srv://sih_nep:sihnep@cluster0.3qdkhrp.mongodb.net/test?retryWrites=true&w=majority&appName=Cluster0
```

2. **With different options**:
```
mongodb+srv://sih_nep:sihnep@cluster0.3qdkhrp.mongodb.net/?retryWrites=true&w=majority
```

3. **Minimal connection string**:
```
mongodb+srv://sih_nep:sihnep@cluster0.3qdkhrp.mongodb.net/
```

## Next Steps

1. **Verify credentials in MongoDB Atlas console**
2. **Check network access settings**
3. **Try different connection string formats**
4. **Test with MongoDB Compass first**
5. **Update your `config.env` file with the working connection string**

## Security Notes

- Never commit real credentials to version control
- Use environment variables for sensitive data
- Consider using MongoDB Atlas connection string with proper authentication
- Regularly rotate database passwords

