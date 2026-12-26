/**
 * Creates a demo account (test@example.com) with a high-risk portfolio. Run: npm run seed
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import Decimal from 'decimal.js';

const prisma = new PrismaClient();

/** Create the demo user once; on later runs just print the existing account. */
async function main() {
  try {
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: 'test@example.com' },
    });

    if (existingUser) {
      console.log('✅ Test user already exists with ID:', existingUser.id);
      console.log('   Email: test@example.com');
      console.log('   Password: password123');

      // Show portfolio if it exists
      const portfolio = await prisma.portfolio.findMany({
        where: { userId: existingUser.id },
      });

      if (portfolio.length > 0) {
        console.log('\n   📊 Current Portfolio:');
        portfolio.forEach((holding) => {
          console.log(`      ${holding.symbol}: ${holding.quantity} @ avg ${holding.avgPrice}`);
        });
      }
      return;
    }

    // Create test user with initial balance of 10000
    const hashedPassword = await bcrypt.hash('password123', 10);
    const user = await prisma.user.create({
      data: {
        email: 'test@example.com',
        password: hashedPassword,
        balance: 10000,
      },
    });

    console.log('✅ Test user created successfully!');
    console.log('   Email: test@example.com');
    console.log('   Password: password123');
    console.log('   User ID: ' + user.id);
    console.log('   Initial Balance: $10,000');

    // Create a HIGH-RISK portfolio for testing (80% PEPE, 20% BTC)
    // This will trigger AI warnings about concentration risk
    const pepePortfolio = await prisma.portfolio.create({
      data: {
        userId: user.id,
        symbol: 'DOGE', // Using DOGE as PEPE proxy since DOGE is in our system
        quantity: new Decimal('5000'), // 5000 DOGE at ~0.40 = $2000
        avgPrice: new Decimal('0.40'),
      },
    });

    const btcPortfolio = await prisma.portfolio.create({
      data: {
        userId: user.id,
        symbol: 'BTC',
        quantity: new Decimal('0.05'), // 0.05 BTC at ~65000 = $3250
        avgPrice: new Decimal('65000'),
      },
    });

    console.log('\n📊 Demo Portfolio Created (High Risk - Good for Testing):');
    console.log('   DOGE: 5000 @ $0.40 = ~$2,000 (approx 80% concentration)');
    console.log('   BTC: 0.05 @ $65,000 = ~$3,250 (approx 20%)');
    console.log('   Total Portfolio Value: ~$5,250');
    console.log('   Risk Level: 🔴 HIGH (over-concentrated in DOGE)');

    console.log('\n📌 Use this in your API calls:');
    console.log('   GET /api/balance/' + user.id);
    console.log('   GET /api/portfolio/' + user.id);
    console.log('   GET /api/portfolio/' + user.id + '/health');

    console.log('\n💡 Test Instructions:');
    console.log('   1. Login with test@example.com / password123');
    console.log('   2. Navigate to the dashboard');
    console.log('   3. Click "Kiểm tra ngay" in the Portfolio Health card');
    console.log('   4. AI will flag HIGH RISK due to DOGE concentration!');
  } catch (error) {
    console.error('❌ Error creating test user:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();

