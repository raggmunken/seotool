import type { CheerioAPI } from 'cheerio';
import type { CheckResult, PageData } from '../types';

const CAT = 'Technical SEO';

export function analyzeTechnical($: CheerioAPI, pageData: PageData): CheckResult[] {
  const checks: CheckResult[] = [];

  // ── HTTPS ──
  if (pageData.isHttps) {
    checks.push({ name: 'HTTPS', status: 'pass', message: 'Page served over HTTPS.', category: CAT, weight: 9, score: 9 });
  } else {
    checks.push({ name: 'HTTPS', status: 'fail', message: 'Page is NOT served over HTTPS.', tip: 'Switch to HTTPS immediately. It is a confirmed Google ranking signal since 2014 and browsers flag HTTP sites as "Not Secure".', category: CAT, weight: 9, score: 0 });
  }

  // ── Canonical URL ──
  const canonical = $('link[rel="canonical"]').attr('href');
  if (canonical) {
    const isAbsolute = canonical.startsWith('http');
    if (!isAbsolute) {
      checks.push({ name: 'Canonical URL', status: 'warning', message: 'Canonical URL is relative — should be absolute.', tip: 'Use an absolute URL for the canonical tag (starting with https://). Relative canonicals can cause issues.', category: CAT, weight: 6, score: 3 });
    } else {
      checks.push({ name: 'Canonical URL', status: 'pass', message: `Canonical URL set: ${canonical.substring(0, 70)}${canonical.length > 70 ? '...' : ''}`, category: CAT, weight: 6, score: 6 });
    }
  } else {
    checks.push({ name: 'Canonical URL', status: 'warning', message: 'No canonical URL specified.', tip: 'Add <link rel="canonical" href="..."> to every page. This prevents duplicate content issues and consolidates ranking signals.', category: CAT, weight: 6, score: 0 });
  }

  // ── Server response time ──
  if (pageData.responseTime < 800) {
    checks.push({ name: 'Server Response Time (TTFB)', status: 'pass', message: `Server responded in ${pageData.responseTime}ms.`, category: CAT, weight: 5, score: 5 });
  } else if (pageData.responseTime < 2000) {
    checks.push({ name: 'Server Response Time (TTFB)', status: 'warning', message: `Slow response (${pageData.responseTime}ms). Aim for <800ms.`, tip: 'Optimize TTFB with server-side caching, a CDN, database query optimization, or upgrading your hosting plan.', category: CAT, weight: 5, score: 3 });
  } else {
    checks.push({ name: 'Server Response Time (TTFB)', status: 'fail', message: `Very slow response (${pageData.responseTime}ms).`, tip: 'Your TTFB is over 2 seconds. This severely impacts Core Web Vitals and user experience. Investigate server performance urgently.', category: CAT, weight: 5, score: 1 });
  }

  // ── HTTP status code ──
  if (pageData.statusCode === 200) {
    checks.push({ name: 'HTTP Status Code', status: 'pass', message: 'Status 200 OK.', category: CAT, weight: 5, score: 5 });
  } else if (pageData.statusCode >= 300 && pageData.statusCode < 400) {
    checks.push({ name: 'HTTP Status Code', status: 'warning', message: `Redirect status ${pageData.statusCode}.`, tip: 'Redirects add latency. Update internal links to point directly to the final URL. Avoid redirect chains.', category: CAT, weight: 5, score: 3 });
  } else {
    checks.push({ name: 'HTTP Status Code', status: 'fail', message: `Error status ${pageData.statusCode}.`, tip: 'Fix the server error. Pages with 4xx/5xx status codes will be dropped from search engine indexes.', category: CAT, weight: 5, score: 0 });
  }

  // ── Favicon ──
  const favicon = $('link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]');
  if (favicon.length > 0) {
    const hasAppleTouch = $('link[rel="apple-touch-icon"]').length > 0;
    checks.push({ name: 'Favicon', status: 'pass', message: `Favicon configured${hasAppleTouch ? ' (including Apple touch icon)' : ''}.`, category: CAT, weight: 2, score: 2 });
  } else {
    checks.push({ name: 'Favicon', status: 'warning', message: 'No favicon found.', tip: 'Add a favicon and apple-touch-icon for brand recognition in browser tabs, bookmarks, and Google search results.', category: CAT, weight: 2, score: 0 });
  }

  // ── URL structure ──
  try {
    const urlObj = new URL(pageData.url);
    const path = urlObj.pathname;
    const issues: string[] = [];

    if (path !== path.toLowerCase()) issues.push('contains uppercase');
    if (path.includes('_')) issues.push('uses underscores (use hyphens)');
    if (path.length > 100) issues.push('path is too long');
    if (/[%]/.test(path)) issues.push('contains encoded characters');
    if (urlObj.search.length > 50) issues.push('has many URL parameters');

    if (issues.length > 0) {
      checks.push({ name: 'URL Structure', status: 'warning', message: `URL issues: ${issues.join(', ')}.`, tip: 'Use short, lowercase, hyphen-separated URLs with keywords. Avoid parameters, underscores, and encoded characters.', category: CAT, weight: 4, score: 2 });
    } else {
      checks.push({ name: 'URL Structure', status: 'pass', message: 'URL is clean and well-structured.', category: CAT, weight: 4, score: 4 });
    }
  } catch {
    // skip URL check if parsing fails
  }

  // ── Hreflang (International SEO) ──
  const hreflangs = $('link[rel="alternate"][hreflang]');
  if (hreflangs.length > 0) {
    const hasSelfRef = hreflangs.toArray().some(el => {
      const href = $(el).attr('href') || '';
      return href === pageData.url || href === canonical;
    });
    const hasXDefault = $('link[rel="alternate"][hreflang="x-default"]').length > 0;

    const intlIssues: string[] = [];
    if (!hasSelfRef) intlIssues.push('missing self-referencing hreflang');
    if (!hasXDefault) intlIssues.push('missing x-default');

    if (intlIssues.length > 0) {
      checks.push({ name: 'Hreflang Tags', status: 'warning', message: `${hreflangs.length} hreflang tag(s) found but: ${intlIssues.join(', ')}.`, tip: 'Every page with hreflang must include a self-referencing tag and an x-default fallback. Tags must be bidirectional.', category: CAT, weight: 4, score: 2 });
    } else {
      checks.push({ name: 'Hreflang Tags', status: 'pass', message: `${hreflangs.length} hreflang tag(s) properly configured.`, category: CAT, weight: 4, score: 4 });
    }
  }

  // ── Compression header ──
  const encoding = pageData.headers['content-encoding'] || '';
  if (encoding.includes('br') || encoding.includes('gzip')) {
    checks.push({ name: 'Compression', status: 'pass', message: `Content compressed with ${encoding.includes('br') ? 'Brotli' : 'Gzip'}.`, category: CAT, weight: 3, score: 3 });
  } else {
    checks.push({ name: 'Compression', status: 'warning', message: 'No compression detected (Gzip/Brotli).', tip: 'Enable Brotli or Gzip compression on your server. It typically reduces transfer size by 60-80%.', category: CAT, weight: 3, score: 0 });
  }

  // ── Cache-Control header ──
  const cacheControl = pageData.headers['cache-control'] || '';
  if (cacheControl && !cacheControl.includes('no-store')) {
    checks.push({ name: 'Cache Headers', status: 'pass', message: `Cache-Control: ${cacheControl.substring(0, 60)}.`, category: CAT, weight: 2, score: 2 });
  } else if (!cacheControl) {
    checks.push({ name: 'Cache Headers', status: 'warning', message: 'No Cache-Control header found.', tip: 'Set appropriate Cache-Control headers for static assets to improve repeat visit performance.', category: CAT, weight: 2, score: 0 });
  }

  // ── Web app manifest ──
  const manifest = $('link[rel="manifest"]');
  if (manifest.length > 0) {
    checks.push({ name: 'Web App Manifest', status: 'pass', message: 'Web app manifest found (PWA ready).', category: CAT, weight: 1, score: 1 });
  }

  return checks;
}
