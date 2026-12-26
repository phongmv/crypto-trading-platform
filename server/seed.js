/**
 * Creates a demo account (test@example.com) with sample holdings. Run: npm run seed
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

    // Sample holdings so the portfolio and AI screens have data to show
    await prisma.portfolio.create({
      data: {
        userId: user.id,
        symbol: 'DOGE',
        quantity: new Decimal('5000'),
        avgPrice: new Decimal('0.40'),
      },
    });

    await prisma.portfolio.create({
      data: {
        userId: user.id,
        symbol: 'BTC',
        quantity: new Decimal('0.05'),
        avgPrice: new Decimal('65000'),
      },
    });

    console.log('\n📊 Demo portfolio created:');
    console.log('   DOGE: 5000 @ $0.40');
    console.log('   BTC: 0.05 @ $65,000');

    console.log('\n📌 Use this in your API calls:');
    console.log('   GET /api/balance/' + user.id);
    console.log('   GET /api/portfolio/' + user.id);
    console.log('   GET /api/portfolio/' + user.id + '/health');

    console.log('\n💡 Test Instructions:');
    console.log('   1. Login with test@example.com / password123');
    console.log('   2. Navigate to the dashboard');
    console.log('   3. Open AI Insights > Portfolio Health and click "Check now"');
  } catch (error) {
    console.error('❌ Error creating test user:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();

