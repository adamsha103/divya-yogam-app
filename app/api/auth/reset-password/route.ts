import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma, withDbRetry } from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { token, newPassword } = body;

    if (!token || !newPassword) {
      return NextResponse.json({ error: 'Reset token and new password are required' }, { status: 400 });
    }

    if (newPassword.length < 6) {
      return NextResponse.json({ error: 'New password must be at least 6 characters long' }, { status: 400 });
    }

    // Hash token to look up in DB
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const resetTokenRecord = await withDbRetry(() =>
      prisma.passwordResetToken.findUnique({
        where: { token: hashedToken },
        include: { user: true },
      })
    );

    if (!resetTokenRecord || resetTokenRecord.used) {
      return NextResponse.json({ error: 'Invalid or already used reset token' }, { status: 400 });
    }

    if (new Date() > resetTokenRecord.expiresAt) {
      return NextResponse.json({ error: 'Reset token has expired. Please request a new one.' }, { status: 400 });
    }

    // Hash new password
    const newHashedPassword = await hashPassword(newPassword);

    // Update User password and mark token as used
    await withDbRetry(() =>
      prisma.$transaction([
        prisma.user.update({
          where: { id: resetTokenRecord.userId },
          data: { password: newHashedPassword },
        }),
        prisma.passwordResetToken.update({
          where: { id: resetTokenRecord.id },
          data: { used: true },
        }),
      ])
    );

    return NextResponse.json({
      success: true,
      message: 'Password reset successfully. You can now login with your new password.',
    });
  } catch (error: any) {
    console.error('Reset Password API Error:', error);
    let msg = error?.message || 'Reset password failed';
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
