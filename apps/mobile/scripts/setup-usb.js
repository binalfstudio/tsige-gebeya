const { execSync } = require('child_process');
const fs = require('fs');

const adbPaths = [
  'C:\\platform-tools\\adb.exe',
  'adb'
];

let adb = 'adb';
for (const p of adbPaths) {
  if (p !== 'adb' && fs.existsSync(p)) {
    adb = p;
    break;
  }
}

try {
  const devices = execSync(`"${adb}" devices`, { encoding: 'utf8' });
  const hasDevice = devices.split('\n').slice(1).some(line => line.includes('\tdevice'));
  if (hasDevice) {
    execSync(`"${adb}" reverse tcp:8081 tcp:8081`, { stdio: 'ignore' });
    execSync(`"${adb}" reverse tcp:4000 tcp:4000`, { stdio: 'ignore' });
    console.log('📱 USB Device detected: Auto-reversed tcp:8081 (Expo) and tcp:4000 (Backend API)');
  } else {
    console.log('⚠️ USB cable not connected or phone locked. If using USB cable: plug in phone, unlock screen, and turn ON USB debugging.');
  }
} catch {
  // Silent fallback
}
