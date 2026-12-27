# SchoolAI Automator - One-click Local Android APK Builder (Windows)
$ErrorActionPreference = 'Stop'

$projDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $projDir

Write-Host "=== 1. Checking Java & Android SDK ===" -ForegroundColor Cyan
if (-not $env:JAVA_HOME) {
  $localJdk = "C:\Users\ahama\.gemini\antigravity\scratch\toolchain\jdk21"
  if (Test-Path "$localJdk\bin\java.exe") {
    $env:JAVA_HOME = $localJdk
    $env:PATH = "$localJdk\bin;$env:PATH"
  }
}
if (-not $env:ANDROID_HOME) {
  $candidates = @(
    "$env:LOCALAPPDATA\Android\Sdk",
    "C:\Android\Sdk",
    "C:\Users\ahama\.gemini\antigravity\scratch\toolchain\android-sdk"
  )
  foreach ($c in $candidates) {
    if (Test-Path $c) {
      $env:ANDROID_HOME = $c
      $env:ANDROID_SDK_ROOT = $c
      break
    }
  }
}
Write-Host "JAVA_HOME    = $env:JAVA_HOME"
Write-Host "ANDROID_HOME = $env:ANDROID_HOME"

if (-not $env:ANDROID_HOME) {
  throw "Android SDK nahi mila! Android Studio install karein ya GitHub Actions se cloud APK banayein."
}

Write-Host "=== 2. Building Web App ===" -ForegroundColor Cyan
npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw "Web build fail hua!" }

Write-Host "=== 3. Syncing Android Capacitor Project ===" -ForegroundColor Cyan
if (-not (Test-Path "android")) {
  npx.cmd cap add android
}
npx.cmd cap sync android
if ($LASTEXITCODE -ne 0) { throw "Capacitor sync fail hua!" }

Write-Host "=== 4. Compiling Debug APK with Gradle ===" -ForegroundColor Cyan
Set-Location "$projDir\android"
.\gradlew.bat assembleDebug --no-daemon
if ($LASTEXITCODE -ne 0) { throw "Gradle APK build fail hua!" }

$apkSrc = "$projDir\android\app\build\outputs\apk\debug\app-debug.apk"
$apkDst = "$projDir\SchoolAI-Automator-debug.apk"
Copy-Item $apkSrc $apkDst -Force

Write-Host ""
Write-Host "SUCCESS! APK Ready at:" -ForegroundColor Green
Write-Host "  $apkDst" -ForegroundColor Yellow
