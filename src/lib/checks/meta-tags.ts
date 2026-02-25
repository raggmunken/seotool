import type { CheerioAPI } from 'cheerio';
import type { CheckResult, PageData } from '../types';

const CAT = 'Meta Tags';

export function analyzeMetaTags($: CheerioAPI, pageData: PageData): CheckResult[] {
  const checks: CheckResult[] = [];

  // ── Title tag ──
  const title = $('title').text().trim();
  if (!title) {
    checks.push({ name: 'Title Tag', status: 'fail', message: 'Missing <title> tag.', tip: 'Add a unique, descriptive <title> tag between 30-60 characters. It is the most important on-page SEO element and directly affects rankings on Google and Bing.', category: CAT, weight: 10, score: 0 });
  } else if (title.length < 30) {
    checks.push({ name: 'Title Tag', status: 'warning', message: `Title is too short (${title.length} chars). Aim for 30-60 characters.`, tip: 'Expand your title with relevant keywords. Place the primary keyword near the beginning for maximum impact.', category: CAT, weight: 10, score: 5 });
  } else if (title.length > 60) {
    checks.push({ name: 'Title Tag', status: 'warning', message: `Title is too long (${title.length} chars). May be truncated in SERPs.`, tip: 'Keep your title under 60 characters so it displays fully in Google and Bing search results.', category: CAT, weight: 10, score: 6 });
  } else {
    checks.push({ name: 'Title Tag', status: 'pass', message: `Good title (${title.length} chars): "${title.substring(0, 60)}"`, category: CAT, weight: 10, score: 10 });
  }

  // ── Meta description ──
  const metaDesc = $('meta[name="description"]').attr('content')?.trim() || '';
  if (!metaDesc) {
    checks.push({ name: 'Meta Description', status: 'fail', message: 'Missing meta description.', tip: 'Add a compelling meta description (120-160 chars). Bing uses it as a direct ranking factor. Include target keywords and a call-to-action.', category: CAT, weight: 8, score: 0 });
  } else if (metaDesc.length < 120) {
    checks.push({ name: 'Meta Description', status: 'warning', message: `Meta description is short (${metaDesc.length} chars). Aim for 120-160.`, tip: 'Expand your description to better sell the page in search results. Put the most important info first.', category: CAT, weight: 8, score: 4 });
  } else if (metaDesc.length > 160) {
    checks.push({ name: 'Meta Description', status: 'warning', message: `Meta description may be truncated (${metaDesc.length} chars).`, tip: 'Keep under 160 characters. Google rewrites 62%+ of descriptions, but a well-crafted one can still be used.', category: CAT, weight: 8, score: 5 });
  } else {
    checks.push({ name: 'Meta Description', status: 'pass', message: `Good meta description (${metaDesc.length} chars).`, category: CAT, weight: 8, score: 8 });
  }

  // ── Viewport meta ──
  const viewport = $('meta[name="viewport"]').attr('content') || '';
  if (!viewport) {
    checks.push({ name: 'Viewport Meta', status: 'fail', message: 'Missing viewport meta tag. Page is not mobile-friendly.', tip: 'Add <meta name="viewport" content="width=device-width, initial-scale=1">. This is mandatory for mobile-first indexing.', category: CAT, weight: 7, score: 0 });
  } else if (viewport.includes('user-scalable=no') || viewport.includes('maximum-scale=1')) {
    checks.push({ name: 'Viewport Meta', status: 'warning', message: 'Viewport disables user scaling — accessibility issue.', tip: 'Remove user-scalable=no and maximum-scale=1. Users must be able to zoom for accessibility compliance (WCAG).', category: CAT, weight: 7, score: 4 });
  } else {
    checks.push({ name: 'Viewport Meta', status: 'pass', message: 'Viewport meta tag is properly configured.', category: CAT, weight: 7, score: 7 });
  }

  // ── Charset ──
  const charset = $('meta[charset]').length > 0 || $('meta[http-equiv="Content-Type"]').length > 0;
  if (!charset) {
    checks.push({ name: 'Charset Declaration', status: 'warning', message: 'No charset declaration found.', tip: 'Add <meta charset="UTF-8"> as the first element in <head> (within the first 1024 bytes).', category: CAT, weight: 3, score: 0 });
  } else {
    checks.push({ name: 'Charset Declaration', status: 'pass', message: 'Charset is declared.', category: CAT, weight: 3, score: 3 });
  }

  // ── Robots meta ──
  const robotsMeta = $('meta[name="robots"]').attr('content') || '';
  const googlebotMeta = $('meta[name="googlebot"]').attr('content') || '';
  const allRobots = `${robotsMeta} ${googlebotMeta}`.toLowerCase();
  if (allRobots.includes('noindex')) {
    checks.push({ name: 'Robots Meta', status: 'fail', message: 'Page is set to noindex — it will NOT appear in search results.', tip: 'Remove noindex if you want this page indexed. Check both robots and googlebot meta tags.', category: CAT, weight: 9, score: 0 });
  } else if (allRobots.includes('nofollow')) {
    checks.push({ name: 'Robots Meta', status: 'warning', message: 'Page has nofollow — links on this page won\'t pass authority.', tip: 'Remove nofollow from the robots meta unless you have a specific reason to block link equity flow.', category: CAT, weight: 9, score: 5 });
  } else {
    checks.push({ name: 'Robots Meta', status: 'pass', message: 'Page is indexable and followable by search engines.', category: CAT, weight: 9, score: 9 });
  }

  // ── X-Robots-Tag header ──
  const xRobotsTag = (pageData.headers['x-robots-tag'] || '').toLowerCase();
  if (xRobotsTag.includes('noindex')) {
    checks.push({ name: 'X-Robots-Tag Header', status: 'fail', message: 'X-Robots-Tag header contains noindex.', tip: 'The server is sending an X-Robots-Tag header that blocks indexing. Fix this in your server configuration.', category: CAT, weight: 5, score: 0 });
  } else if (xRobotsTag) {
    checks.push({ name: 'X-Robots-Tag Header', status: 'pass', message: `X-Robots-Tag: ${xRobotsTag}`, category: CAT, weight: 5, score: 5 });
  }

  // ── Language attribute ──
  const lang = $('html').attr('lang') || '';
  if (!lang) {
    checks.push({ name: 'Language Attribute', status: 'warning', message: 'Missing lang attribute on <html> tag.', tip: 'Add lang="en" (or your language) to <html>. Helps search engines and screen readers understand the page language.', category: CAT, weight: 4, score: 0 });
  } else {
    checks.push({ name: 'Language Attribute', status: 'pass', message: `Language set to "${lang}".`, category: CAT, weight: 4, score: 4 });
  }

  // ── Doctype ──
  const hasDoctype = pageData.html.trim().toLowerCase().startsWith('<!doctype');
  if (!hasDoctype) {
    checks.push({ name: 'DOCTYPE', status: 'warning', message: 'Missing <!DOCTYPE html> declaration.', tip: 'Add <!DOCTYPE html> as the very first line. It ensures browsers render in standards mode.', category: CAT, weight: 2, score: 0 });
  } else {
    checks.push({ name: 'DOCTYPE', status: 'pass', message: 'DOCTYPE declaration present.', category: CAT, weight: 2, score: 2 });
  }

  // ── Max-snippet directive (AI Overviews) ──
  const hasMaxSnippet = allRobots.includes('max-snippet');
  const maxSnippetRestricted = /max-snippet:\s*\d/.test(allRobots) && !allRobots.includes('max-snippet:-1');
  if (maxSnippetRestricted) {
    checks.push({ name: 'Max-Snippet Directive', status: 'warning', message: 'max-snippet restricts how much text Google can use in AI Overviews.', tip: 'Set max-snippet:-1 to allow Google to use your full content in AI Overviews and featured snippets. Restricting it reduces your AI search visibility.', category: CAT, weight: 3, score: 1 });
  }

  // ── Content-Type header ──
  const contentType = pageData.headers['content-type'] || '';
  if (!contentType.includes('utf-8') && !contentType.includes('UTF-8')) {
    checks.push({ name: 'Content-Type Header', status: 'warning', message: 'Content-Type header missing UTF-8 charset.', tip: 'Ensure your server sends Content-Type: text/html; charset=UTF-8 for proper character encoding.', category: CAT, weight: 2, score: 0 });
  } else {
    checks.push({ name: 'Content-Type Header', status: 'pass', message: 'Content-Type header includes UTF-8.', category: CAT, weight: 2, score: 2 });
  }

  return checks;
}
