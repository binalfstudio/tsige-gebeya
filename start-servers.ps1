# Tsige Gebeya - Start Servers
# Double-click START.bat to run this

$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host ""
Write-Host "  Tsige Gebeya - Starting servers..." -ForegroundColor Green
Write-Host ""

# Free port 4000
$c1 = netstat -ano 2>$null | Select-String ":4000 "
foreach ($line in $c1) {
    $parts = ($line.ToString().Trim() -split '\s+')
    $pid4 = $parts[-1]
    if ($pid4 -match '^\d+$') { Stop-Process -Id ([int]$pid4) -Force -ErrorAction SilentlyContinue }
}

# Free port 5173
$c2 = netstat -ano 2>$null | Select-String ":5173 "
foreach ($line in $c2) {
    $parts = ($line.ToString().Trim() -split '\s+')
    $pid5 = $parts[-1]
    if ($pid5 -match '^\d+$') { Stop-Process -Id ([int]$pid5) -Force -ErrorAction SilentlyContinue }
}

Start-Sleep -Seconds 2

# Start API
Write-Host "  [1/2] Starting API on port 4000..." -ForegroundColor Cyan
$env:NODE_ENV = "development"
$apiLog    = "$env:TEMP\tsige_api.log"
$apiErrLog = "$env:TEMP\tsige_api_err.log"
Remove-Item $apiLog,$apiErrLog -ErrorAction SilentlyContinue

$apiProc = Start-Process `
    -FilePath "$root\apps\api\node_modules\.bin\tsx.CMD" `
    -ArgumentList "watch src/server.ts" `
    -WorkingDirectory "$root\apps\api" `
    -NoNewWindow -PassThru `
    -RedirectStandardOutput $apiLog `
    -RedirectStandardError  $apiErrLog

Write-Host "  API started (PID $($apiProc.Id))" -ForegroundColor DarkGray

# Wait for API
Write-Host "  Waiting for API..." -ForegroundColor Yellow
$ready = $false
for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep -Seconds 1
    try {
        $res = Invoke-RestMethod -Uri "http://localhost:4000/api/v1/health" -TimeoutSec 2
        if ($res.data.status -eq "ok") { $ready = $true; break }
    } catch { }
    Write-Host "  . " -NoNewline
}
Write-Host ""

if ($ready) {
    Write-Host "  API is ready!" -ForegroundColor Green
} else {
    Write-Host "  API may not have started. Check: $apiLog" -ForegroundColor Red
}

# Start Web
Write-Host "  [2/2] Starting Web on port 5173..." -ForegroundColor Cyan
$webLog    = "$env:TEMP\tsige_web.log"
$webErrLog = "$env:TEMP\tsige_web_err.log"
Remove-Item $webLog,$webErrLog -ErrorAction SilentlyContinue

$webProc = Start-Process `
    -FilePath "$root\apps\web\node_modules\.bin\vite.CMD" `
    -WorkingDirectory "$root\apps\web" `
    -NoNewWindow -PassThru `
    -RedirectStandardOutput $webLog `
    -RedirectStandardError  $webErrLog

Write-Host "  Web started (PID $($webProc.Id))" -ForegroundColor DarkGray
Start-Sleep -Seconds 3

Write-Host ""
Write-Host "  =========================================" -ForegroundColor Green
Write-Host "  Both servers are running!" -ForegroundColor Green
Write-Host ""
Write-Host "  Website : http://localhost:5173"
Write-Host "  API     : http://localhost:4000"
Write-Host ""
Write-Host "  Logs: $apiLog"
Write-Host "        $webLog"
Write-Host ""
Write-Host "  Press Ctrl+C or close this window to stop." -ForegroundColor Yellow
Write-Host "  =========================================" -ForegroundColor Green
Write-Host ""

Start-Process "http://localhost:5173"

# Keep alive and auto-restart if API dies
try {
    while ($true) {
        Start-Sleep -Seconds 15
        if ($apiProc.HasExited) {
            Write-Host "  API stopped - restarting..." -ForegroundColor Yellow
            $env:NODE_ENV = "development"
            $apiProc = Start-Process `
                -FilePath "$root\apps\api\node_modules\.bin\tsx.CMD" `
                -ArgumentList "src/server.ts" `
                -WorkingDirectory "$root\apps\api" `
                -NoNewWindow -PassThru `
                -RedirectStandardOutput $apiLog `
                -RedirectStandardError  $apiErrLog
            Write-Host "  API restarted (PID $($apiProc.Id))" -ForegroundColor Green
        }
    }
} finally {
    Write-Host ""
    Write-Host "  Stopping servers..." -ForegroundColor Yellow
    Stop-Process -Id $apiProc.Id -Force -ErrorAction SilentlyContinue
    Stop-Process -Id $webProc.Id -Force -ErrorAction SilentlyContinue
    Write-Host "  Stopped." -ForegroundColor Green
}
