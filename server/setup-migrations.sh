#!/bin/bash
# Setup database migration for Order table

echo "🚀 Running Prisma migration..."
echo ""

# Chạy Prisma db push để tạo Order table
npx prisma db push --skip-generate

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Migration completed successfully!"
    echo "✅ Order table created in database"
    echo ""
    echo "🔄 Regenerating Prisma client..."
    npx prisma generate
    echo ""
    echo "✅ Prisma client regenerated"
    echo ""
    echo "🎉 Setup complete! Your server is ready to use Orders feature."
else
    echo ""
    echo "❌ Migration failed. Please check your DATABASE_URL in .env"
    exit 1
fi

