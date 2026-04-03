#!/usr/bin/env node

const { execSync } = require('child_process');
const path = require('path');

console.log('🔨 Building Android app...');

try {
  // Переходим в android папку
  const androidPath = path.join(__dirname, 'android');
  
  // Запускаем gradlew через node
  console.log('📦 Running gradlew clean...');
  execSync('./gradlew clean', { 
    cwd: androidPath,
    stdio: 'inherit',
    shell: '/bin/bash'
  });
  
  console.log('📦 Running gradlew assembleDebug...');
  execSync('./gradlew assembleDebug', { 
    cwd: androidPath,
    stdio: 'inherit',
    shell: '/bin/bash'
  });
  
  console.log('✅ Build completed!');
  console.log('📱 APK location: android/app/build/outputs/apk/debug/app-debug.apk');
  
  // Устанавливаем на эмулятор
  console.log('📲 Installing on emulator...');
  execSync('adb install -r app/build/outputs/apk/debug/app-debug.apk', {
    cwd: path.join(androidPath, 'app/build/outputs/apk/debug'),
    stdio: 'inherit'
  });
  
  console.log('🚀 App installed! Launching...');
  execSync('adb shell am start -n com.buildify/.MainActivity', {
    stdio: 'inherit'
  });
  
  console.log('✨ Done!');
} catch (error) {
  console.error('❌ Build failed:', error.message);
  process.exit(1);
}


