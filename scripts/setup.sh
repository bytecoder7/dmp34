#!/usr/bin/env bash
set -euo pipefail

# =============================================================================
# MelodX – Local Setup Script (Bash)
# =============================================================================

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
NC='\033[0m'

info()    { echo -e "${CYAN}[MelodX]${NC} $1"; }
success() { echo -e "${GREEN}[OK]${NC} $1"; }
warn()    { echo -e "${YELLOW}[WARN]${NC} $1"; }
fail()    { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

# Navigate to project root (parent of scripts/)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_ROOT"

info "Running setup in $PROJECT_ROOT"

# 1. Check Node.js version (>= 18 required, 20+ recommended)
if ! command -v node >/dev/null 2>&1; then
  fail "Node.js is not installed. Please install Node.js 18+ (20+ recommended)."
fi

NODE_VERSION_RAW="$(node -v | sed 's/^v//')"
NODE_MAJOR="$(echo "$NODE_VERSION_RAW" | cut -d'.' -f1)"

if [ "$NODE_MAJOR" -lt 18 ]; then
  fail "Node.js v$NODE_VERSION_RAW detected. Node.js 18+ is required (20+ recommended)."
elif [ "$NODE_MAJOR" -lt 20 ]; then
  warn "Node.js v$NODE_VERSION_RAW detected. Node.js 20+ is recommended by package.json."
else
  success "Node.js v$NODE_VERSION_RAW detected."
fi

if ! command -v npm >/dev/null 2>&1; then
  fail "npm is not installed."
fi

# 2. Copy .env.example -> .env.local if missing
if [ ! -f ".env.local" ]; then
  if [ -f ".env.example" ]; then
    cp .env.example .env.local
    success "Created .env.local from .env.example."
    warn "Remember to fill in DATABASE_URL, NEXTAUTH_SECRET, ADMIN_USERNAME, ADMIN_PASSWORD, GEMINI_API_KEY, and YOUTUBE_API_KEY in .env.local."
  else
    fail ".env.example not found. Cannot create .env.local."
  fi
else
  info ".env.local already exists — skipping copy."
fi

# 3. Install npm dependencies
info "Installing npm dependencies..."
npm install
success "Dependencies installed."

# 4. Generate Prisma client
info "Generating Prisma Client..."
npx prisma generate
success "Prisma Client generated."

# 5. Run Prisma database migrations
info "Running Prisma database migrations (prisma migrate dev)..."
if npx prisma migrate dev; then
  success "Database migrations applied."
else
  warn "prisma migrate dev did not complete. Ensure PostgreSQL is running and DATABASE_URL in .env.local is valid, then run: npx prisma migrate dev && npx prisma db seed"
  exit 1
fi

# 6. Seed database
info "Seeding database..."
npx prisma db seed
success "Database seeded with sample catalog."

echo ""
echo -e "${GREEN}============================================================${NC}"
echo -e "${GREEN}  MelodX setup complete!${NC}"
echo -e "${GREEN}============================================================${NC}"
echo ""
echo "Next steps:"
echo "  1. Verify your secrets and API keys in .env.local"
echo "     (including ADMIN_USERNAME and ADMIN_PASSWORD for /admin/login)"
echo "  2. Start the development server:"
echo "       npm run dev"
echo "  3. Visit:"
echo "       Public site:  http://localhost:3000"
echo "       Admin portal: http://localhost:3000/admin/login"
echo ""
