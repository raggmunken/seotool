import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

const SUBSCRIBERS_FILE = path.join(process.cwd(), 'data', 'subscribers.json');

interface Subscriber {
  email: string;
  url: string;
  subscribedAt: string;
}

async function ensureDataDir() {
  const dir = path.dirname(SUBSCRIBERS_FILE);
  try {
    await fs.mkdir(dir, { recursive: true });
  } catch {
    // directory exists
  }
}

async function getSubscribers(): Promise<Subscriber[]> {
  try {
    const data = await fs.readFile(SUBSCRIBERS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, url } = body;

    if (!email || typeof email !== 'string') {
      return NextResponse.json(
        { error: 'Please provide a valid email address.' },
        { status: 400 }
      );
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Invalid email format.' },
        { status: 400 }
      );
    }

    await ensureDataDir();
    const subscribers = await getSubscribers();

    // Check if already subscribed
    const existing = subscribers.find(
      (s) => s.email.toLowerCase() === email.toLowerCase()
    );

    if (!existing) {
      subscribers.push({
        email: email.toLowerCase(),
        url: url || '',
        subscribedAt: new Date().toISOString(),
      });
      await fs.writeFile(SUBSCRIBERS_FILE, JSON.stringify(subscribers, null, 2));
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Subscribe error:', error);
    return NextResponse.json(
      { error: 'An error occurred. Please try again.' },
      { status: 500 }
    );
  }
}
