// Test the timeslots API
const http = require('http');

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
    'Authorization': 'Bearer test-token' // You'll need a valid token
  }
};

console.log('🧪 Testing timeslots API...');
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
      } else {
        console.log('❌ API test failed:', response.message);
      }
    } catch (e) {
      console.log('❌ Failed to parse response:', e.message);
    }
  });
});

req.on('error', (e) => {
  console.error('❌ Request error:', e.message);
});

req.write(postData);
req.end();

