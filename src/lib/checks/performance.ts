import type { CheerioAPI } from 'cheerio';
import type { CheckResult, PageData } from '../types';

const CAT = 'Performance';

export function analyzePerformance($: CheerioAPI, pageData: PageData): CheckResult[] {
  const checks: CheckResult[] = [];

  // ── HTML size ──
  const htmlSizeBytes = Buffer.byteLength(pageData.html, 'utf-8');
  const htmlSizeKb = Math.round(htmlSizeBytes / 1024);
  if (htmlSizeKb > 500) {
    checks.push({ name: 'HTML Size', status: 'fail', message: `HTML is very large (${htmlSizeKb}KB).`, tip: 'Reduce HTML size by removing inline styles/scripts, minifying HTML, and reducing DOM elements. Large HTML delays parsing and LCP.', category: CAT, weight: 4, score: 1 });
  } else if (htmlSizeKb > 200) {
    checks.push({ name: 'HTML Size', status: 'warning', message: `HTML is ${htmlSizeKb}KB — somewhat large.`, tip: 'Consider reducing DOM size. Remove unnecessary wrappers and move inline content to external files.', category: CAT, weight: 4, score: 2 });
  } else {
    checks.push({ name: 'HTML Size', status: 'pass', message: `HTML size is good (${htmlSizeKb}KB).`, category: CAT, weight: 4, score: 4 });
  }

  // ── DOM size ──
  const domElements = $('*').length;
  if (domElements > 3000) {
    checks.push({ name: 'DOM Size', status: 'fail', message: `Excessive DOM size (${domElements} elements). Target <1500.`, tip: 'Reduce DOM nodes by simplifying your HTML structure. Excessive DOM sizes degrade INP (Interaction to Next Paint) and overall performance.', category: CAT, weight: 4, score: 0 });
  } else if (domElements > 1500) {
    checks.push({ name: 'DOM Size', status: 'warning', message: `Large DOM (${domElements} elements).`, tip: 'Keep DOM under 1500 elements for optimal performance. Remove unnecessary wrappers, hidden elements, and unused code.', category: CAT, weight: 4, score: 2 });
  } else {
    checks.push({ name: 'DOM Size', status: 'pass', message: `Good DOM size (${domElements} elements).`, category: CAT, weight: 4, score: 4 });
  }

  // ── Render-blocking scripts ──
  const blockingScripts = $('head script:not([async]):not([defer]):not([type="application/ld+json"]):not([type="application/json"])');
  if (blockingScripts.length > 3) {
    checks.push({ name: 'Render-Blocking Scripts', status: 'warning', message: `${blockingScripts.length} render-blocking scripts in <head>.`, tip: 'Add async or defer attributes to non-critical scripts, or move them to the bottom of <body>. Render-blocking scripts delay LCP.', category: CAT, weight: 5, score: 1 });
  } else if (blockingScripts.length > 0) {
    checks.push({ name: 'Render-Blocking Scripts', status: 'warning', message: `${blockingScripts.length} potentially render-blocking script(s) in <head>.`, tip: 'Consider adding defer to scripts that don\'t need to execute immediately.', category: CAT, weight: 5, score: 3 });
  } else {
    checks.push({ name: 'Render-Blocking Scripts', status: 'pass', message: 'No render-blocking scripts in <head>.', category: CAT, weight: 5, score: 5 });
  }

  // ── Inline styles ──
  const inlineStyles = $('[style]').length;
  if (inlineStyles > 30) {
    checks.push({ name: 'Inline Styles', status: 'warning', message: `${inlineStyles} elements with inline styles — excessive.`, tip: 'Move inline styles to external CSS files for better caching, maintainability, and reduced HTML size.', category: CAT, weight: 3, score: 1 });
  } else {
    checks.push({ name: 'Inline Styles', status: 'pass', message: `Minimal inline styles (${inlineStyles}).`, category: CAT, weight: 3, score: 3 });
  }

  // ── Resource hints ──
  const preconnect = $('link[rel="preconnect"]').length;
  const dnsPrefetch = $('link[rel="dns-prefetch"]').length;
  const preload = $('link[rel="preload"]').length;

  if (preconnect > 0 || preload > 0) {
    checks.push({ name: 'Resource Hints', status: 'pass', message: `Resource hints found: ${preconnect} preconnect, ${dnsPrefetch} dns-prefetch, ${preload} preload.`, category: CAT, weight: 3, score: 3 });
  } else {
    const externalScripts = $('script[src]').filter((_, el) => {
      const src = $(el).attr('src') || '';
      try { return new URL(src, pageData.url).hostname !== new URL(pageData.url).hostname; } catch { return false; }
    }).length;
    if (externalScripts > 2) {
      checks.push({ name: 'Resource Hints', status: 'warning', message: `${externalScripts} external scripts but no preconnect/dns-prefetch hints.`, tip: 'Add <link rel="preconnect"> for critical third-party origins (analytics, fonts, CDNs). This reduces connection time by 100-300ms.', category: CAT, weight: 3, score: 0 });
    }
  }

  // ── Font loading ──
  const fontLinks = $('link[rel="stylesheet"][href*="font"], link[rel="stylesheet"][href*="Font"]');
  const fontPreloads = $('link[rel="preload"][as="font"]');
  if (fontLinks.length > 0 && fontPreloads.length === 0) {
    checks.push({ name: 'Font Loading', status: 'warning', message: `${fontLinks.length} external font stylesheet(s) without preload hints.`, tip: 'Preload critical fonts with <link rel="preload" as="font" crossorigin>. Use font-display: swap in your CSS to prevent invisible text (FOIT).', category: CAT, weight: 3, score: 1 });
  } else if (fontPreloads.length > 0) {
    checks.push({ name: 'Font Loading', status: 'pass', message: `${fontPreloads.length} font(s) preloaded for fast rendering.`, category: CAT, weight: 3, score: 3 });
  }

  // ── CSS/JS file counts ──
  const cssFiles = $('link[rel="stylesheet"]').length;
  const jsFiles = $('script[src]').length;
  const totalAssets = cssFiles + jsFiles;
  if (totalAssets > 30) {
    checks.push({ name: 'Asset Count', status: 'warning', message: `${cssFiles} CSS + ${jsFiles} JS files (${totalAssets} total) — consider bundling.`, tip: 'Reduce HTTP requests by bundling CSS/JS files. Each request adds latency, especially on mobile networks.', category: CAT, weight: 3, score: 1 });
  } else {
    checks.push({ name: 'Asset Count', status: 'pass', message: `${cssFiles} CSS + ${jsFiles} JS files — reasonable.`, category: CAT, weight: 3, score: 3 });
  }

  // ── Fetch priority for LCP ──
  const fetchPriorityHigh = $('img[fetchpriority="high"], link[fetchpriority="high"]').length;
  if (fetchPriorityHigh > 0) {
    checks.push({ name: 'Fetch Priority', status: 'pass', message: `${fetchPriorityHigh} element(s) with fetchpriority="high" for LCP optimization.`, category: CAT, weight: 2, score: 2 });
  }

  // ── Iframes ──
  const iframes = $('iframe');
  if (iframes.length > 3) {
    checks.push({ name: 'Iframes', status: 'warning', message: `${iframes.length} iframes found — can slow rendering.`, tip: 'Lazy-load non-critical iframes with loading="lazy". Excessive iframes increase page weight and complicate crawling.', category: CAT, weight: 2, score: 0 });
  }

  return checks;
}
