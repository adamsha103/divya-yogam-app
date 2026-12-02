import { NextRequest, NextResponse } from 'next/server';
import { prisma, withDbRetry } from '@/lib/prisma';
import { comparePassword, signToken } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { identifier, password } = body; // identifier can be email or 10-digit mobile

    if (!identifier || !password) {
      return NextResponse.json({ error: 'Email/Mobile and Password are required' }, { status: 400 });
    }

    const cleanIdentifier = String(identifier).trim();
    const cleanMobile = cleanIdentifier.replace(/\D/g, '').slice(-10);
    const cleanEmail = cleanIdentifier.toLowerCase();

    const adminUsername = (process.env.ADMIN_USERNAME || 'admin').toLowerCase();

    const is10DigitMobile = /^\d{10}$/.test(cleanMobile);
    const orConditions: any[] = [{ email: cleanEmail }];
    if (is10DigitMobile) {
      orConditions.push({ mobile: cleanMobile });
    }
    if (cleanEmail === adminUsername || cleanEmail === 'admin') {
      orConditions.push({ role: 'ADMIN' as const });
    }

    const user = await withDbRetry(() =>
      prisma.user.findFirst({
        where: {
          OR: orConditions,
        },
      })
    );

    if (!user) {
      return NextResponse.json({ error: 'No account found with this email/mobile. Please register first.' }, { status: 401 });
    }

    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      return NextResponse.json({ error: 'Invalid password. Please try again.' }, { status: 401 });
    }

    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    const response = NextResponse.json({
      success: true,
      message: 'Login successful',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
      },
    });

    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    });

    return response;
  } catch (error: any) {
    console.error('Login API Error:', error);
    let msg = error?.message || 'Login failed';
    if (
      msg.includes('Timed out fetching a new connection') ||
      msg.includes('connection pool') ||
      error?.code === 'P2024' ||
      error?.code === 'P1001'
    ) {
      msg = 'Database connection timed out. The server was waking up, please try logging in again.';
    } else if (msg.includes('Invalid `prisma') || msg.includes('prisma.')) {
      msg = 'A temporary database error occurred. Please try again in a moment.';
    }
    return NextResponse.json({ 
      error: msg,
      name: error?.name,
      code: error?.code
    }, { status: 500 });
  }
}
