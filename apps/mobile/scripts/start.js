const { execSync, spawn } = require('child_process');
const os = require('os');
const fs = require('fs');
const path = require('path');

// 1. Detect the best reachable LAN IPv4 address (excluding virtual/internal adapters)
function getLanIp() {
  const interfaces = os.networkInterfaces();
  
  // Prefer Wi-Fi or Wireless adapters first
  const order = ['wi-fi', 'wifi', 'wireless', 'wlan', 'ethernet', 'local area connection'];
  const sortedNames = Object.keys(interfaces).sort((a, b) => {
    const aLower = a.toLowerCase();
    const bLower = b.toLowerCase();
    const aIndex = order.findIndex(prefix => aLower.includes(prefix));
    const bIndex = order.findIndex(prefix => bLower.includes(prefix));
    return (aIndex === -1 ? 999 : aIndex) - (bIndex === -1 ? 999 : bIndex);
  });

  for (const name of sortedNames) {
    if (/virtual|vbox|vmnet|pseudo/i.test(name)) continue;
    for (const net of interfaces[name] || []) {
      if (
        net.family === 'IPv4' &&
        !net.internal &&
        !net.address.startsWith('192.168.56.') &&
        !net.address.startsWith('169.254.')
      ) {
        return net.address;
      }
    }
  }
  return 'localhost';
}

const lanIp = getLanIp();
console.log(`\n==================================================`);
console.log(`🚀 Tsige Gebeya — Mobile Development Setup`);
console.log(`🌐 Detected Network IP: ${lanIp}`);

// 2. Try ADB reverse port forwarding for USB-connected Android phones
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

let usbConnected = false;
try {
  const devicesOutput = execSync(`"${adb}" devices`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const lines = devicesOutput.split('\n').slice(1);
  usbConnected = lines.some(line => line.includes('\tdevice'));
  if (usbConnected) {
    execSync(`"${adb}" reverse tcp:8081 tcp:8081`, { stdio: 'ignore' });
    execSync(`"${adb}" reverse tcp:4000 tcp:4000`, { stdio: 'ignore' });
    console.log(`📱 USB Android Device: DETECTED & FORWARDED!`);
    console.log(`   - tcp:8081 -> Metro Bundler (Localhost)`);
    console.log(`   - tcp:4000 -> Backend API (Localhost)`);
  } else {
    console.log(`📱 USB Android Device: No active device found via ADB.`);
    console.log(`   If using USB cable:`);
    console.log(`   1) Connect phone to PC via USB`);
    console.log(`   2) Unlock phone screen & allow USB debugging`);
  }
} catch {
  // ADB not available or restricted
}

// 3. Configure API URL & Metro Packager Host
// When USB device is attached, Expo & phone communicate directly via localhost
// When connecting over Wi-Fi, Metro and API bind to lanIp
const targetHost = usbConnected ? 'localhost' : lanIp;
const apiUrl = `http://${targetHost}:4000/api/v1`;

process.env.REACT_NATIVE_PACKAGER_HOSTNAME = targetHost;
process.env.EXPO_PUBLIC_API_URL = apiUrl;

// Update .env file for Expo CLI
const envPath = path.resolve(__dirname, '..', '.env');
fs.writeFileSync(envPath, `EXPO_PUBLIC_API_URL=${apiUrl}\nREACT_NATIVE_PACKAGER_HOSTNAME=${targetHost}\n`);

console.log(`🔗 Backend API: ${apiUrl}`);
console.log(`📲 Metro Host:  ${targetHost}:8081`);
console.log(`==================================================\n`);

// 4. Forward execution to Expo CLI with all CLI arguments passed (e.g. --clear)
const extraArgs = process.argv.slice(2).join(' ');
const isWindows = process.platform === 'win32';
const fullCommand = isWindows
  ? `npx.cmd expo start ${extraArgs}`.trim()
  : `npx expo start ${extraArgs}`.trim();

const child = spawn(fullCommand, {
  stdio: 'inherit',
  env: process.env,
  shell: true,
  cwd: path.resolve(__dirname, '..')
});

child.on('error', (err) => {
  // Fallback to shell if cmd invocation fails directly
  const fallback = spawn(`npx expo start ${process.argv.slice(2).join(' ')}`, {
    stdio: 'inherit',
    env: process.env,
    shell: true,
    cwd: path.resolve(__dirname, '..')
  });
  fallback.on('exit', (code) => process.exit(code || 0));
});

child.on('exit', (code) => {
  process.exit(code || 0);
});
