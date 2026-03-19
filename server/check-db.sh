#!/bin/bash
# Check database status and migration

echo "🔍 Checking database and migration status..."
echo ""

# Check if server is running
echo "1️⃣  Checking if Order table exists..."
curl -s http://localhost:5001/api/debug/db-check | jq . 2>/dev/null || echo "❌ Server not running or invalid response"

echo ""
echo "2️⃣  To fix the issue, run one of these commands in the server directory:"
echo ""
echo "   Option A (Recommended): npm run setup-db"
echo "   Option B: npx prisma db push"
echo "   Option C: npx prisma migrate deploy"
echo ""
echo "3️⃣  After running the command, restart the server:"
echo "   npm run dev"
echo ""

