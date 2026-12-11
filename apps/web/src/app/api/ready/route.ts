import { NextResponse } from 'next/server';

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    status: 'ready',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
}
