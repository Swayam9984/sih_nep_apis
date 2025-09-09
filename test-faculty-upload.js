// Test faculty CSV upload
const http = require('http');
const fs = require('fs');
const FormData = require('form-data');

async function getAuthToken() {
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

async function testFacultyUpload(token, filePath) {
  return new Promise((resolve, reject) => {
    console.log(`\n🧪 Testing faculty CSV upload...`);
    
    if (!fs.existsSync(filePath)) {
      reject(new Error(`File not found: ${filePath}`));
      return;
    }

    const form = new FormData();
    form.append('file', fs.createReadStream(filePath));

    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/upload/csv?type=faculty',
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
            console.log('✅ Faculty upload successful!');
            console.log(`📊 Created: ${response.data.createdCount} records`);
            console.log(`❌ Errors: ${response.data.errorCount} records`);
            
            if (response.data.errors && response.data.errors.length > 0) {
              console.log('🔍 First few errors:');
              response.data.errors.slice(0, 3).forEach(error => {
                console.log(`  - ${error}`);
              });
            }
          } else {
            console.log('❌ Faculty upload failed:', response.message);
            if (response.details) {
              console.log('📋 Details:', response.details);
            }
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

async function testFacultyFormat() {
  return new Promise((resolve, reject) => {
    console.log(`\n📋 Getting faculty CSV format...`);
    
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/csv-format?type=faculty',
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
            console.log('✅ Faculty CSV format retrieved:');
            console.log(`📝 Description: ${response.data.description}`);
            console.log(`📋 Required columns: ${response.data.requiredColumns.join(', ')}`);
            console.log(`📋 Optional columns: ${response.data.optionalColumns.join(', ')}`);
            console.log('📊 Sample data:', JSON.stringify(response.data.sampleData, null, 2));
            if (response.data.notes) {
              console.log('📝 Notes:');
              response.data.notes.forEach(note => {
                console.log(`  - ${note}`);
              });
            }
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
    
    // Test faculty format
    await testFacultyFormat();
    
    // Test faculty upload with proper file
    await testFacultyUpload(token, 'faculty-sample.csv');
    
    console.log('\n🎉 Faculty upload test completed!');
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

main();

