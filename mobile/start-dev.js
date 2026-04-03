#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting Metro Bundler...\n');
console.log('📱 Make sure the app is installed on your emulator!');
console.log('📡 Metro will reload the app with fresh code\n');

// Запускаем Metro
const metro = spawn('npx', ['react-native', 'start', '--reset-cache'], {
  cwd: __dirname,
  stdio: 'inherit',
  shell: true
});

metro.on('error', (error) => {
  console.error('❌ Failed to start Metro:', error);
  process.exit(1);
});

metro.on('close', (code) => {
  if (code !== 0) {
    console.error(`❌ Metro exited with code ${code}`);
    process.exit(code);
  }
});

// Ctrl+C handling
process.on('SIGINT', () => {
  metro.kill('SIGINT');
  process.exit();
});


