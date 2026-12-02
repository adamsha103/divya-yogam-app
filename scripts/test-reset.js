const { PrismaClient } = require('@prisma/client');
const { PrismaNeon } = require('@prisma/adapter-neon');
const { Pool, neonConfig } = require('@neondatabase/serverless');

neonConfig.poolQueryViaFetch = true;

async function testFullFlow() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const adapter = new PrismaNeon(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    console.log('1. Testing findUnique...');
    const user = await prisma.user.findUnique({ where: { email: 'aadhamshah@gmail.com' } });
    console.log('User found:', user?.id);

    console.log('2. Testing updateMany...');
    await prisma.passwordResetToken.updateMany({
      where: { userId: user.id, used: false },
      data: { used: true }
    });
    console.log('updateMany succeeded');

    console.log('3. Testing create...');
    const token = await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token: 'test_token_' + Date.now(),
        expiresAt: new Date(Date.now() + 3600000)
      }
    });
    console.log('create succeeded:', token.id);

    console.log('4. Testing transaction (reset password)...');
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { updatedAt: new Date() }
      }),
      prisma.passwordResetToken.update({
        where: { id: token.id },
        data: { used: true }
      })
    ]);
    console.log('Transaction succeeded!');
  } catch (err) {
    console.error('FAILED:', err);
  } finally {
    await pool.end();
  }
}

testFullFlow();
