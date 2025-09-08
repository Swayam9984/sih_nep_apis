// Test timeslots API with proper authentication
const http = require('http');

// First, let's get a valid JWT token by registering a user
async function getAuthToken() {
  return new Promise((resolve, reject) => {
    const registerData = JSON.stringify({
      email: "testuser@example.com",
      password: "password123",
      role: "admin",
      firstName: "Test",
      lastName: "User",
      phone: "+9876543210"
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

    console.log('🔐 Registering user to get auth token...');
    
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          if (response.success && response.data && response.data.token) {
            console.log('✅ User registered successfully');
            resolve(response.data.token);
          } else {
            console.log('⚠️ Registration response:', response);
            // Try to get token from login instead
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
      email: "testuser@example.com",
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

    console.log('🔐 Logging in user...');
    
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          if (response.success && response.data && response.data.token) {
            console.log('✅ User logged in successfully');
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

async function testTimeslotAPI(token) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({
      day: "Monday",
      startTime: "09:00",
      endTime: "11:00"
    });

    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/timeslots',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
        'Authorization': `Bearer ${token}`
      }
    };

    console.log('🧪 Testing timeslots API with auth token...');
    console.log('📝 Request data:', postData);

    const req = http.request(options, (res) => {
      console.log(`📊 Status: ${res.statusCode}`);
      console.log(`📋 Headers:`, res.headers);

      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        console.log('📄 Response:', data);
        try {
          const response = JSON.parse(data);
          if (response.success) {
            console.log('✅ API test successful!');
            console.log('⏱️ Duration calculated:', response.data.timeslot.duration, 'minutes');
            console.log('📊 Created timeslot:', response.data.timeslot);
            resolve(response);
          } else {
            console.log('❌ API test failed:', response.message);
            reject(new Error(response.message));
          }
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

    req.write(postData);
    req.end();
  });
}

async function main() {
  try {
    // Get authentication token
    const token = await getAuthToken();
    console.log('🔑 Got auth token:', token.substring(0, 20) + '...');
    
    // Test timeslots API
    await testTimeslotAPI(token);
    
    console.log('\n🎉 All tests completed successfully!');
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

main();
