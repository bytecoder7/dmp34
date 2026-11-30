# =============================================================================
# MelodX – Local Setup Script (Windows PowerShell)
# =============================================================================

$ErrorActionPreference = "Stop"

function Write-Info($msg)    { Write-Host "[MelodX] $msg" -ForegroundColor Cyan }
function Write-Success($msg) { Write-Host "[OK] $msg" -ForegroundColor Green }
function Write-Warn($msg)    { Write-Host "[WARN] $msg" -ForegroundColor Yellow }
function Write-Fail($msg)    { Write-Host "[ERROR] $msg" -ForegroundColor Red; exit 1 }

# Navigate to project root (parent of scripts\)
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Resolve-Path (Join-Path $ScriptDir "..")
Set-Location $ProjectRoot

Write-Info "Running setup in $ProjectRoot"

# 1. Check Node.js version (>= 18 required, 20+ recommended)
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) {
    Write-Fail "Node.js is not installed. Please install Node.js 18+ (20+ recommended)."
}

$nodeVersionRaw = (node -v).Trim().TrimStart("v")
$nodeMajor = [int]($nodeVersionRaw.Split(".")[0])

if ($nodeMajor -lt 18) {
    Write-Fail "Node.js v$nodeVersionRaw detected. Node.js 18+ is required (20+ recommended)."
} elseif ($nodeMajor -lt 20) {
    Write-Warn "Node.js v$nodeVersionRaw detected. Node.js 20+ is recommended by package.json."
} else {
    Write-Success "Node.js v$nodeVersionRaw detected."
}

$npmCmd = Get-Command npm -ErrorAction SilentlyContinue
if (-not $npmCmd) {
    Write-Fail "npm is not installed."
}

# 2. Copy .env.example -> .env.local if missing
if (-not (Test-Path ".env.local")) {
    if (Test-Path ".env.example") {
        Copy-Item ".env.example" ".env.local"
        Write-Success "Created .env.local from .env.example."
        Write-Warn "Remember to fill in DATABASE_URL, NEXTAUTH_SECRET, ADMIN_USERNAME, ADMIN_PASSWORD, GEMINI_API_KEY, and YOUTUBE_API_KEY in .env.local."
    } else {
        Write-Fail ".env.example not found. Cannot create .env.local."
    }
} else {
    Write-Info ".env.local already exists — skipping copy."
}

# 3. Install npm dependencies
Write-Info "Installing npm dependencies..."
npm install
if ($LASTEXITCODE -ne 0) { Write-Fail "npm install failed." }
Write-Success "Dependencies installed."

# 4. Generate Prisma client
Write-Info "Generating Prisma Client..."
npx prisma generate
if ($LASTEXITCODE -ne 0) { Write-Fail "npx prisma generate failed." }
Write-Success "Prisma Client generated."

# 5. Run Prisma database migrations
Write-Info "Running Prisma database migrations (prisma migrate dev)..."
npx prisma migrate dev
if ($LASTEXITCODE -ne 0) {
    Write-Warn "prisma migrate dev did not complete. Ensure PostgreSQL is running and DATABASE_URL in .env.local is valid, then run: npx prisma migrate dev; npx prisma db seed"
    exit 1
}
Write-Success "Database migrations applied."

# 6. Seed database
Write-Info "Seeding database..."
npx prisma db seed
if ($LASTEXITCODE -ne 0) { Write-Fail "npx prisma db seed failed." }
Write-Success "Database seeded with sample catalog."

Write-Host ""
Write-Host "============================================================" -ForegroundColor Green
Write-Host "  MelodX setup complete!" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:"
Write-Host "  1. Verify your secrets and API keys in .env.local"
Write-Host "     (including ADMIN_USERNAME and ADMIN_PASSWORD for /admin/login)"
Write-Host "  2. Start the development server:"
Write-Host "       npm run dev"
Write-Host "  3. Visit:"
Write-Host "       Public site:  http://localhost:3000"
Write-Host "       Admin portal: http://localhost:3000/admin/login"
Write-Host ""
