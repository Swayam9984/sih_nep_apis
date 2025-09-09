// Test file type validation for CSV upload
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

async function testFileUpload(token, filePath, type, description) {
  return new Promise((resolve, reject) => {
    console.log(`\n🧪 Testing ${description}...`);
    
    if (!fs.existsSync(filePath)) {
      reject(new Error(`File not found: ${filePath}`));
      return;
    }

    const form = new FormData();
    form.append('file', fs.createReadStream(filePath));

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
            console.log('✅ Upload successful!');
            console.log(`📊 Created: ${response.data.createdCount} records`);
            console.log(`❌ Errors: ${response.data.errorCount} records`);
          } else {
            console.log('❌ Upload failed:', response.message);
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

async function main() {
  try {
    // Get auth token
    const token = await getAuthToken();
    
    // Test 1: Upload valid CSV file
    await testFileUpload(token, 'swayam-nscc-students.csv', 'students', 'Valid CSV file upload');
    
    // Test 2: Try to upload an image file (should fail)
    if (fs.existsSync('swayam nscc pic.jpg')) {
      await testFileUpload(token, 'swayam nscc pic.jpg', 'students', 'Image file upload (should fail)');
    } else {
      console.log('\n⚠️ Image file "swayam nscc pic.jpg" not found, skipping image upload test');
    }
    
    console.log('\n🎉 File validation tests completed!');
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

main();

