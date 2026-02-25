import { NextRequest, NextResponse } from 'next/server';
import { fetchPage } from '@/lib/fetcher';
import { analyzeSeo } from '@/lib/analyzer';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { url, keyword } = body;

    if (!url || typeof url !== 'string') {
      return NextResponse.json(
        { error: 'Please provide a valid URL.' },
        { status: 400 }
      );
    }

    // Basic URL validation
    let normalizedUrl = url.trim();
    if (!/^https?:\/\//i.test(normalizedUrl)) {
      normalizedUrl = 'https://' + normalizedUrl;
    }

    try {
      new URL(normalizedUrl);
    } catch {
      return NextResponse.json(
        { error: 'Invalid URL format. Please enter a valid website address.' },
        { status: 400 }
      );
    }

    const kw = typeof keyword === 'string' ? keyword.trim() : undefined;
    const pageData = await fetchPage(normalizedUrl, kw);
    const result = await analyzeSeo(pageData);

    return NextResponse.json(result);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';

    if (message.includes('ENOTFOUND') || message.includes('getaddrinfo')) {
      return NextResponse.json(
        { error: 'Could not reach the website. Please check the URL and try again.' },
        { status: 400 }
      );
    }

    if (message.includes('timeout') || message.includes('ETIMEDOUT')) {
      return NextResponse.json(
        { error: 'The website took too long to respond. Please try again later.' },
        { status: 408 }
      );
    }

    console.error('Analysis error:', message);
    return NextResponse.json(
      { error: 'An error occurred while analyzing the page. Please try again.' },
      { status: 500 }
    );
  }
}
