// Simple script to help restart the development server
const { spawn } = require('child_process');
const path = require('path');

console.log('🔄 Restarting development server...');

// Kill any existing Next.js processes
if (process.platform === 'win32') {
  spawn('taskkill', ['/f', '/im', 'node.exe'], { stdio: 'inherit' });
} else {
  spawn('pkill', ['-f', 'next'], { stdio: 'inherit' });
}

// Wait a moment then start the server
setTimeout(() => {
  console.log('🚀 Starting development server...');
  const server = spawn('npm', ['run', 'dev'], {
    stdio: 'inherit',
    cwd: process.cwd()
  });

  server.on('error', (err) => {
    console.error('Failed to start server:', err);
  });

  server.on('close', (code) => {
    console.log(`Server process exited with code ${code}`);
  });
}, 2000);

