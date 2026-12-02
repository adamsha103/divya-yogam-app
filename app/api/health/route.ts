import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  const dbUrl = process.env.DATABASE_URL || '';
  const sanitizedUrl = dbUrl ? dbUrl.replace(/:[^:@]+@/, ':****@') : 'NOT_SET';

  try {
    const userCount = await prisma.user.count();
    return NextResponse.json({
      status: 'ok',
      database: 'connected',
      userCount,
      dbUrl: sanitizedUrl,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        status: 'error',
        database: 'failed',
        error: error?.message || String(error),
        name: error?.name,
        code: error?.code,
        dbUrl: sanitizedUrl,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
