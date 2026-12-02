$ErrorActionPreference = 'Stop'
$serverScript = Join-Path (Join-Path $PSScriptRoot 'server') 'server.js'
try {
  $matches = Get-CimInstance Win32_Process | Where-Object {
    $_.Name -match '^node(\.exe)?$' -and $_.CommandLine -and $_.CommandLine.Contains($serverScript)
  }
  foreach ($process in $matches) { Stop-Process -Id $process.ProcessId -Force -ErrorAction SilentlyContinue }
  Add-Type -AssemblyName System.Windows.Forms
  [System.Windows.Forms.MessageBox]::Show('KL Remote Desktop has been stopped.', 'KL Remote Desktop', 'OK', 'Information') | Out-Null
} catch {
  Add-Type -AssemblyName System.Windows.Forms
  [System.Windows.Forms.MessageBox]::Show($_.Exception.Message, 'KL Remote Desktop', 'OK', 'Error') | Out-Null
}
