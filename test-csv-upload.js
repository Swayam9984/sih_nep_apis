// Test CSV upload functionality
const http = require('http');
const fs = require('fs');
const FormData = require('form-data');

async function getAuthToken() {
  return new Promise((resolve, reject) => {
    const registerData = JSON.stringify({
      email: "csv-test@example.com",
      password: "password123",
      role: "admin",
      firstName: "CSV",
      lastName: "Test",
      phone: "+1111111111"
    });

    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/auth/register',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(registerData)
      }
    };

    console.log('🔐 Getting auth token...');
    
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          if (response.success && response.data && response.data.token) {
            console.log('✅ Auth token obtained');
            resolve(response.data.token);
          } else {
            console.log('⚠️ Registration response:', response);
            // Try login
            loginUser().then(resolve).catch(reject);
          }
        } catch (e) {
          console.log('⚠️ Registration failed, trying login...');
          loginUser().then(resolve).catch(reject);
        }
      });
    });

    req.on('error', (e) => {
      console.log('⚠️ Registration error, trying login...');
      loginUser().then(resolve).catch(reject);
    });

    req.write(registerData);
    req.end();
  });
}

async function loginUser() {
  return new Promise((resolve, reject) => {
    const loginData = JSON.stringify({
      email: "csv-test@example.com",
      password: "password123"
    });

    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/auth/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(loginData)
      }
    };

    console.log('🔐 Logging in...');
    
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          if (response.success && response.data && response.data.token) {
            console.log('✅ Login successful');
            resolve(response.data.token);
          } else {
            console.log('❌ Login failed:', response);
            reject(new Error('Login failed'));
          }
        } catch (e) {
          console.log('❌ Login error:', e.message);
          reject(e);
        }
      });
    });

    req.on('error', (e) => {
      reject(e);
    });

    req.write(loginData);
    req.end();
  });
}

async function testCSVUpload(token, csvFilePath, type) {
  return new Promise((resolve, reject) => {
    console.log(`\n🧪 Testing CSV upload for ${type}...`);
    
    if (!fs.existsSync(csvFilePath)) {
      reject(new Error(`CSV file not found: ${csvFilePath}`));
      return;
    }

    const form = new FormData();
    form.append('file', fs.createReadStream(csvFilePath));

    const options = {
      hostname: 'localhost',
      port: 3000,
      path: `/api/upload/csv?type=${type}`,
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        ...form.getHeaders()
      }
    };

    const req = http.request(options, (res) => {
      console.log(`📊 Status: ${res.statusCode}`);
      
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          console.log('📄 Response:', JSON.stringify(response, null, 2));
          
          if (response.success) {
            console.log('✅ CSV upload successful!');
            console.log(`📊 Created: ${response.data.createdCount} records`);
            console.log(`❌ Errors: ${response.data.errorCount} records`);
            
            if (response.data.errors && response.data.errors.length > 0) {
              console.log('🔍 First few errors:');
              response.data.errors.slice(0, 3).forEach(error => {
                console.log(`  - ${error}`);
              });
            }
          } else {
            console.log('❌ CSV upload failed:', response.message);
          }
          
          resolve(response);
        } catch (e) {
          console.log('❌ Failed to parse response:', e.message);
          reject(e);
        }
      });
    });

    req.on('error', (e) => {
      console.error('❌ Request error:', e.message);
      reject(e);
    });

    form.pipe(req);
  });
}

async function testCSVFormat(type) {
  return new Promise((resolve, reject) => {
    console.log(`\n📋 Getting CSV format for ${type}...`);
    
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: `/api/csv-format?type=${type}`,
      method: 'GET'
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          if (response.success) {
            console.log('✅ CSV format retrieved:');
            console.log(`📝 Description: ${response.data.description}`);
            console.log(`📋 Required columns: ${response.data.requiredColumns.join(', ')}`);
            console.log(`📋 Optional columns: ${response.data.optionalColumns.join(', ')}`);
            console.log('📊 Sample data:', JSON.stringify(response.data.sampleData, null, 2));
          } else {
            console.log('❌ Failed to get format:', response.message);
          }
          resolve(response);
        } catch (e) {
          reject(e);
        }
      });
    });

    req.on('error', (e) => {
      reject(e);
    });

    req.end();
  });
}

async function main() {
  try {
    // Get auth token
    const token = await getAuthToken();
    
    // Test CSV format endpoint
    await testCSVFormat('students');
    
    // Test CSV upload with sample file
    await testCSVUpload(token, 'final-test-students.csv', 'students');
    
    console.log('\n🎉 CSV upload test completed!');
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

main();
