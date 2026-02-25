import axios from 'axios';
import type { PageData } from './types';

async function fetchText(url: string): Promise<string | undefined> {
  try {
    const res = await axios.get(url, {
      timeout: 5000,
      maxRedirects: 3,
      responseType: 'text',
      validateStatus: (s) => s === 200,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; SEOAnalyzer/1.0; +https://seotool.app)',
      },
    });
    return typeof res.data === 'string' ? res.data : undefined;
  } catch {
    return undefined;
  }
}

export async function fetchPage(url: string, keyword?: string): Promise<PageData> {
  let normalizedUrl = url.trim();
  if (!/^https?:\/\//i.test(normalizedUrl)) {
    normalizedUrl = 'https://' + normalizedUrl;
  }

  const start = Date.now();

  const response = await axios.get(normalizedUrl, {
    timeout: 15000,
    maxRedirects: 5,
    headers: {
      'User-Agent':
        'Mozilla/5.0 (compatible; SEOAnalyzer/1.0; +https://seotool.app)',
      Accept:
        'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
    },
    validateStatus: (status) => status < 500,
    responseType: 'text',
  });

  const responseTime = Date.now() - start;
  const parsedUrl = new URL(normalizedUrl);
  const isHttps = parsedUrl.protocol === 'https:';
  const origin = parsedUrl.origin;

  const headers: Record<string, string> = {};
  for (const [key, value] of Object.entries(response.headers)) {
    if (typeof value === 'string') {
      headers[key] = value;
    }
  }

  // Fetch auxiliary files in parallel
  const [robotsTxt, sitemapRes, llmsTxt] = await Promise.all([
    fetchText(`${origin}/robots.txt`),
    fetchText(`${origin}/sitemap.xml`),
    fetchText(`${origin}/llms.txt`),
  ]);

  return {
    url: normalizedUrl,
    html: typeof response.data === 'string' ? response.data : String(response.data),
    statusCode: response.status,
    redirectUrl: response.request?.res?.responseUrl !== normalizedUrl
      ? response.request?.res?.responseUrl
      : undefined,
    responseTime,
    headers,
    isHttps,
    keyword: keyword || undefined,
    robotsTxt,
    sitemapExists: sitemapRes !== undefined && sitemapRes.includes('<urlset'),
    llmsTxt,
  };
}
