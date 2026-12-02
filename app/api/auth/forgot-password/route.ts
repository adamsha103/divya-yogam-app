import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma, withDbRetry } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json({ error: 'Email address is required' }, { status: 400 });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const user = await withDbRetry(() =>
      prisma.user.findUnique({
        where: { email: cleanEmail },
      })
    );

    if (!user) {
      // Return success even if email not found to prevent user enumeration
      return NextResponse.json({
        success: true,
        message: 'If an account exists with this email, a password reset token has been generated.',
      });
    }

    // Generate secure random token
    const plainToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(plainToken).digest('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiry

    // Store new token in DB as a single insert query
    await withDbRetry(() =>
      prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          token: hashedToken,
          expiresAt,
        },
      })
    );

    return NextResponse.json({
      success: true,
      message: 'Password reset link/token generated successfully.',
      resetToken: plainToken,
      resetUrl: `/reset-password?token=${plainToken}`,
    });
  } catch (error: any) {
    console.error('Forgot Password API Error:', error);
    let msg = error?.message || 'Forgot password request failed';
    if (
      msg.includes('Timed out fetching a new connection') ||
      msg.includes('connection pool') ||
      error?.code === 'P2024' ||
      error?.code === 'P1001'
    ) {
      msg = 'Database connection timed out. Please try again.';
    } else if (msg.includes('Invalid `prisma') || msg.includes('prisma.')) {
      msg = 'A temporary database error occurred. Please try again.';
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
