import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  void request;
  return NextResponse.json(
    {
      error: 'Online payments are temporarily unavailable. Please submit an order request instead.',
      requestUrl: '/cart/request-order',
    },
    { status: 503 },
  );
}
