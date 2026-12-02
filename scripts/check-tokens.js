// Check token table
const { PrismaClient } = require('@prisma/client');
const { PrismaNeon } = require('@prisma/adapter-neon');
const { Pool, neonConfig } = require('@neondatabase/serverless');

neonConfig.poolQueryViaFetch = true;

async function check() {
  console.log('Connecting with URL:', process.env.DATABASE_URL ? 'FOUND' : 'MISSING');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const adapter = new PrismaNeon(pool);
  const prisma = new PrismaClient({ adapter, log: ['error', 'warn'] });

  try {
    const user = await prisma.user.findUnique({ where: { email: 'aadhamshah@gmail.com' } });
    console.log('User found:', user?.id, user?.email);

    const tables = await prisma.$queryRaw`SELECT table_name::text FROM information_schema.tables WHERE table_schema='public';`;
    console.log('Tables:', tables.map(t => t.table_name));

    const cols = await prisma.$queryRaw`SELECT column_name::text, data_type::text FROM information_schema.columns WHERE table_name = 'PasswordResetToken';`;
    console.log('Cols in PasswordResetToken:', cols);

    const count = await prisma.passwordResetToken.count();
    console.log('PasswordResetToken count:', count);

    const upd = await prisma.passwordResetToken.updateMany({
      where: { userId: user.id, used: false },
      data: { used: true }
    });
    console.log('UpdateMany result:', upd);

    const created = await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token: 'test_token_' + Date.now(),
        expiresAt: new Date(Date.now() + 3600000)
      }
    });
    console.log('Created record:', created);

    // Also test raw query on PasswordResetToken
    const rawTokens = await prisma.$queryRaw`SELECT * FROM "PasswordResetToken" LIMIT 5;`;
    console.log('Raw tokens sample:', rawTokens);
  } catch (err) {
    console.error('Error during check:', err);
  } finally {
    await pool.end();
  }
}

check();
