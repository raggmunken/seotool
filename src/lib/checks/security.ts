import type { CheckResult, PageData } from '../types';

const CAT = 'Security';

export function analyzeSecurity(pageData: PageData): CheckResult[] {
  const checks: CheckResult[] = [];
  const h = pageData.headers;

  // ── HSTS ──
  const hsts = h['strict-transport-security'] || '';
  if (hsts) {
    const maxAge = hsts.match(/max-age=(\d+)/);
    const hasSubdomains = hsts.includes('includeSubDomains');
    const age = maxAge ? parseInt(maxAge[1]) : 0;
    if (age >= 31536000) {
      checks.push({ name: 'HSTS (Strict-Transport-Security)', status: 'pass', message: `HSTS enabled: max-age=${age}${hasSubdomains ? ' includeSubDomains' : ''}.`, category: CAT, weight: 6, score: 6 });
    } else {
      checks.push({ name: 'HSTS (Strict-Transport-Security)', status: 'warning', message: `HSTS max-age too short (${age}s). Use at least 1 year (31536000).`, tip: 'Set Strict-Transport-Security: max-age=31536000; includeSubDomains for full HSTS protection.', category: CAT, weight: 6, score: 3 });
    }
  } else {
    checks.push({ name: 'HSTS (Strict-Transport-Security)', status: 'warning', message: 'No HSTS header found.', tip: 'Add Strict-Transport-Security: max-age=31536000; includeSubDomains. HSTS eliminates HTTP→HTTPS redirect latency and prevents SSL stripping attacks.', category: CAT, weight: 6, score: 0 });
  }

  // ── Content-Security-Policy ──
  const csp = h['content-security-policy'] || '';
  if (csp) {
    checks.push({ name: 'Content-Security-Policy', status: 'pass', message: 'CSP header is set.', category: CAT, weight: 5, score: 5 });
  } else {
    checks.push({ name: 'Content-Security-Policy', status: 'warning', message: 'No Content-Security-Policy header.', tip: 'Add a CSP header to prevent XSS attacks and unauthorized script execution. This signals security hygiene to browsers and search engines.', category: CAT, weight: 5, score: 0 });
  }

  // ── X-Content-Type-Options ──
  const xcto = h['x-content-type-options'] || '';
  if (xcto.includes('nosniff')) {
    checks.push({ name: 'X-Content-Type-Options', status: 'pass', message: 'X-Content-Type-Options: nosniff is set.', category: CAT, weight: 3, score: 3 });
  } else {
    checks.push({ name: 'X-Content-Type-Options', status: 'warning', message: 'Missing X-Content-Type-Options: nosniff header.', tip: 'Add X-Content-Type-Options: nosniff to prevent MIME-type sniffing attacks.', category: CAT, weight: 3, score: 0 });
  }

  // ── X-Frame-Options ──
  const xfo = h['x-frame-options'] || '';
  if (xfo) {
    checks.push({ name: 'X-Frame-Options', status: 'pass', message: `X-Frame-Options: ${xfo}.`, category: CAT, weight: 3, score: 3 });
  } else {
    checks.push({ name: 'X-Frame-Options', status: 'warning', message: 'Missing X-Frame-Options header.', tip: 'Add X-Frame-Options: DENY or SAMEORIGIN to prevent your page from being embedded in iframes (clickjacking protection).', category: CAT, weight: 3, score: 0 });
  }

  // ── Referrer-Policy ──
  const referrer = h['referrer-policy'] || '';
  if (referrer) {
    checks.push({ name: 'Referrer-Policy', status: 'pass', message: `Referrer-Policy: ${referrer}.`, category: CAT, weight: 2, score: 2 });
  } else {
    checks.push({ name: 'Referrer-Policy', status: 'warning', message: 'No Referrer-Policy header set.', tip: 'Add Referrer-Policy: strict-origin-when-cross-origin to control what referrer information is sent with requests.', category: CAT, weight: 2, score: 0 });
  }

  // ── Permissions-Policy ──
  const permissions = h['permissions-policy'] || h['feature-policy'] || '';
  if (permissions) {
    checks.push({ name: 'Permissions-Policy', status: 'pass', message: 'Permissions-Policy header is set.', category: CAT, weight: 2, score: 2 });
  } else {
    checks.push({ name: 'Permissions-Policy', status: 'warning', message: 'No Permissions-Policy header found.', tip: 'Add a Permissions-Policy header to restrict browser features (camera, microphone, geolocation) for better security posture.', category: CAT, weight: 2, score: 0 });
  }

  // ── Mixed content detection ──
  if (pageData.isHttps && pageData.html) {
    const mixedPatterns = [
      /<(?:script|img|iframe|video|audio|source|embed|object)\s[^>]*src=["']http:\/\//i,
      /<link\s[^>]*href=["']http:\/\/[^"']*\.(?:css|js|woff|woff2|ttf|eot)/i,
      /url\(["']?http:\/\//i,
      /<form\s[^>]*action=["']http:\/\//i,
    ];

    const hasMixed = mixedPatterns.some(p => p.test(pageData.html));

    if (hasMixed) {
      checks.push({ name: 'Mixed Content', status: 'fail', message: 'HTTPS page loads resources over insecure HTTP.', tip: 'All resources (scripts, styles, images, fonts) must use HTTPS. Mixed content is blocked by modern browsers and hurts both security and SEO rankings.', category: CAT, weight: 5, score: 0 });
    } else {
      checks.push({ name: 'Mixed Content', status: 'pass', message: 'No mixed content detected — all resources use HTTPS.', category: CAT, weight: 5, score: 5 });
    }
  }

  return checks;
}
