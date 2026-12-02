$ErrorActionPreference = 'Stop'
$serverDir = Join-Path $PSScriptRoot 'server'
$serverScript = Join-Path $serverDir 'server.js'

function Show-Message($text, $title = 'KL Remote Desktop') {
  Add-Type -AssemblyName System.Windows.Forms
  [System.Windows.Forms.MessageBox]::Show($text, $title, 'OK', 'Information') | Out-Null
}

try {
  if (-not (Test-Path $serverScript)) { throw 'Could not find the server folder. Keep this launcher beside the server folder.' }

  # Reuse an already running local instance.
  try {
    Invoke-WebRequest 'http://localhost:3000' -UseBasicParsing -TimeoutSec 2 | Out-Null
    Start-Process 'http://localhost:3000'
    exit
  } catch { }

  if (-not (Get-Command node.exe -ErrorAction SilentlyContinue)) {
    throw 'Node.js is required. Install the Node.js LTS version from https://nodejs.org/ and then double-click this launcher again.'
  }

  if (-not (Test-Path (Join-Path $serverDir 'node_modules\ws'))) {
    $npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
    if (-not $npm) { throw 'npm was not found. Reinstall Node.js LTS from https://nodejs.org/ and try again.' }
    $install = Start-Process -FilePath $npm.Source -ArgumentList 'install' -WorkingDirectory $serverDir -WindowStyle Hidden -Wait -PassThru
    if ($install.ExitCode -ne 0) { throw 'Dependency installation failed. Check your internet connection, then try again.' }
  }

  Start-Process -FilePath (Get-Command node.exe).Source -ArgumentList ('"' + $serverScript + '"') -WorkingDirectory $serverDir -WindowStyle Hidden | Out-Null

  $ready = $false
  for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Milliseconds 500
    try {
      Invoke-WebRequest 'http://localhost:3000' -UseBasicParsing -TimeoutSec 1 | Out-Null
      $ready = $true
      break
    } catch { }
  }
  if (-not $ready) { throw 'The server did not start. Port 3000 may already be in use.' }

  Start-Process 'http://localhost:3000'
} catch {
  Show-Message $_.Exception.Message
}
