# StudyMatch - Start backend + frontend + open Chrome (regular) + Edge (separate user)

$root = "C:\Users\Ron Asher\PycharmProjects\studymatch"

$backendDir  = Join-Path $root "backend"
$frontendDir = Join-Path $root "frontend"
$venvPython  = Join-Path $root ".venv\Scripts\python.exe"

$frontendUrl = "http://localhost:5173"
$backendUrl  = "http://127.0.0.1:8000/docs"

$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$edge   = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"

# Edge separate profile (User B)
$edgeProfile = Join-Path $env:TEMP "sm_userB_edge"

if (!(Test-Path $venvPython)) {
  Write-Host "ERROR: venv python not found: $venvPython"
  exit 1
}

# --- Backend (venv) ---
$backendCmd = "cd /d `"$backendDir`" && `"$venvPython`" -m uvicorn app.main:app --reload"
Start-Process cmd.exe -WorkingDirectory $backendDir -ArgumentList "/k", $backendCmd

# --- Frontend ---
$frontendCmd = "cd /d `"$frontendDir`" && set NODE_OPTIONS=--max-old-space-size=2048 && npm run dev"
Start-Process cmd.exe -WorkingDirectory $frontendDir -ArgumentList "/k", $frontendCmd

Start-Sleep -Seconds 3

# --- Chrome: open normally (uses your existing signed-in profile) ---
if (Test-Path $chrome) {
  Start-Process $chrome -ArgumentList "`"$frontendUrl`""
} else {
  Write-Host "Chrome not found: $chrome"
}

# --- Edge: separate user (User B) ---
if (Test-Path $edge) {
  Start-Process $edge -ArgumentList "--user-data-dir=$edgeProfile --new-window `"$frontendUrl`""
} else {
  Write-Host "Edge not found: $edge"
}

# --- Open API docs (default browser) ---
Start-Process $backendUrl

Write-Host "Started: Backend + Frontend + Chrome(normal) + Edge(separate)"
