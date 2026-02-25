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

  // ── Privacy policy / Terms of Service ──
  const privacyLink = $('a[href*="privacy"], a[href*="datenschutz"], a[href*="gdpr"]');
  const termsLink = $('a[href*="terms"], a[href*="tos"], a[href*="conditions"], a[href*="legal"]');
  const contactLink = $('a[href*="contact"], a[href*="kontakt"], a[href*="support"]');

  const trustPages = [privacyLink.length > 0, termsLink.length > 0, contactLink.length > 0];
  const trustCount = trustPages.filter(Boolean).length;

  if (trustCount >= 3) {
    checks.push({ name: 'Trust Pages', status: 'pass', message: 'Privacy policy, terms of service, and contact page links found.', category: CAT, weight: 3, score: 3 });
  } else if (trustCount >= 1) {
    const missing: string[] = [];
    if (!privacyLink.length) missing.push('privacy policy');
    if (!termsLink.length) missing.push('terms of service');
    if (!contactLink.length) missing.push('contact page');
    checks.push({ name: 'Trust Pages', status: 'warning', message: `Missing links to: ${missing.join(', ')}.`, tip: 'Add links to privacy policy, terms of service, and contact page in your footer. These are E-E-A-T trust signals evaluated by Google and required by GDPR/CCPA.', category: CAT, weight: 3, score: 1 });
  } else {
    checks.push({ name: 'Trust Pages', status: 'warning', message: 'No privacy, terms, or contact page links found.', tip: 'Add footer links to privacy policy, terms of service, and a contact page. Google Quality Raters look for these as trust signals.', category: CAT, weight: 3, score: 0 });
  }

  // ── Google Analytics / Tag Manager detection ──
  const gaScript = $('script[src*="googletagmanager.com"], script[src*="google-analytics.com"], script[src*="gtag/js"]');
  const gaInline = $('script').filter((_, el) => {
    const text = $(el).html() || '';
    return text.includes('gtag(') || text.includes('GoogleAnalyticsObject') || text.includes('ga(') || text.includes('GTM-');
  });

  if (gaScript.length > 0 || gaInline.length > 0) {
    const hasGTM = $('script[src*="googletagmanager.com"]').length > 0 || (gaInline.filter((_, el) => ($(el).html() || '').includes('GTM-')).length > 0);
    checks.push({ name: 'Analytics', status: 'pass', message: `${hasGTM ? 'Google Tag Manager' : 'Google Analytics'} detected.`, category: CAT, weight: 2, score: 2 });
  } else {
    checks.push({ name: 'Analytics', status: 'warning', message: 'No Google Analytics or Tag Manager detected.', tip: 'Install Google Analytics or Tag Manager to track traffic and user behavior. Data-driven insights are essential for SEO improvement.', category: CAT, weight: 2, score: 0 });
  }

  // ── Trailing slash consistency ──
  try {
    const urlObj = new URL(pageData.url);
    const path = urlObj.pathname;
    if (path !== '/' && path.length > 1) {
      const hasTrailingSlash = path.endsWith('/');
      const internalLinks = $('a[href]');
      let inconsistentSlash = 0;
      internalLinks.each((_, el) => {
        const href = $(el).attr('href') || '';
        if (href.startsWith('/') && href.length > 1 && !href.startsWith('//')) {
          const linkHasSlash = href.split('?')[0].split('#')[0].endsWith('/');
          if (linkHasSlash !== hasTrailingSlash) inconsistentSlash++;
        }
      });
      if (inconsistentSlash > 3) {
        checks.push({ name: 'Trailing Slash Consistency', status: 'warning', message: `${inconsistentSlash} internal links have inconsistent trailing slashes.`, tip: 'Pick one style (with or without trailing slash) and be consistent. Inconsistency creates duplicate content issues. Use canonical URLs and redirects.', category: CAT, weight: 2, score: 0 });
      } else {
        checks.push({ name: 'Trailing Slash Consistency', status: 'pass', message: 'Internal links use consistent trailing slash style.', category: CAT, weight: 2, score: 2 });
      }
    }
  } catch {
    // skip if URL parsing fails
  }

  // ── Cookie consent / GDPR banner ──
  const cookieConsent = $('[class*="cookie"], [id*="cookie"], [class*="consent"], [id*="consent"], [class*="gdpr"], [id*="gdpr"], [class*="privacy-banner"], [id*="privacy-banner"]');
  const cookieScript = $('script[src*="cookiebot"], script[src*="onetrust"], script[src*="cookieconsent"], script[src*="trustarc"], script[src*="iubenda"], script[src*="termly"]');

  if (cookieConsent.length > 0 || cookieScript.length > 0) {
    checks.push({ name: 'Cookie Consent', status: 'pass', message: 'Cookie consent / GDPR banner detected.', category: CAT, weight: 2, score: 2 });
  } else {
    checks.push({ name: 'Cookie Consent', status: 'warning', message: 'No cookie consent banner detected.', tip: 'If your site uses cookies or tracking, add a GDPR/CCPA-compliant consent banner. Required by law in EU/California and signals trustworthiness.', category: CAT, weight: 2, score: 0 });
  }

  return checks;
}
