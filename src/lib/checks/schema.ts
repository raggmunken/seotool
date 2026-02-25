import type { CheerioAPI } from 'cheerio';
import type { CheckResult } from '../types';

const CAT = 'Schema & Structured Data';

export function analyzeSchema($: CheerioAPI): CheckResult[] {
  const checks: CheckResult[] = [];

  // ── JSON-LD detection ──
  const jsonLdScripts = $('script[type="application/ld+json"]');
  const jsonLdBlocks: Record<string, unknown>[] = [];

  jsonLdScripts.each((_, el) => {
    try {
      const content = $(el).html() || '';
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) {
        parsed.forEach(item => jsonLdBlocks.push(item));
      } else {
        jsonLdBlocks.push(parsed);
      }
    } catch {
      // invalid JSON-LD
    }
  });

  // ── Microdata detection ──
  const microdataItems = $('[itemscope]');
  const rdfa = $('[typeof]');

  const totalStructuredData = jsonLdBlocks.length + microdataItems.length + rdfa.length;

  if (totalStructuredData === 0) {
    checks.push({ name: 'Structured Data Present', status: 'fail', message: 'No structured data found (JSON-LD, Microdata, or RDFa).', tip: 'Add JSON-LD structured data (Google\'s recommended format). Pages with schema markup have 2.5x higher chance of appearing in AI answers and trigger rich results in Google/Bing.', category: CAT, weight: 8, score: 0 });
  } else {
    const formats = [];
    if (jsonLdBlocks.length > 0) formats.push(`${jsonLdBlocks.length} JSON-LD`);
    if (microdataItems.length > 0) formats.push(`${microdataItems.length} Microdata`);
    if (rdfa.length > 0) formats.push(`${rdfa.length} RDFa`);
    checks.push({ name: 'Structured Data Present', status: 'pass', message: `Structured data found: ${formats.join(', ')}.`, category: CAT, weight: 8, score: 8 });
  }

  // ── JSON-LD format preference ──
  if (totalStructuredData > 0 && jsonLdBlocks.length === 0) {
    checks.push({ name: 'JSON-LD Format', status: 'warning', message: 'Structured data uses Microdata/RDFa instead of JSON-LD.', tip: 'Google recommends JSON-LD as the preferred structured data format. It is easier to maintain and less error-prone than inline Microdata.', category: CAT, weight: 3, score: 1 });
  } else if (jsonLdBlocks.length > 0) {
    checks.push({ name: 'JSON-LD Format', status: 'pass', message: 'Using JSON-LD format (Google recommended).', category: CAT, weight: 3, score: 3 });
  }

  // ── Detect specific schema types ──
  const schemaTypes = new Set<string>();
  jsonLdBlocks.forEach(block => {
    const type = (block['@type'] as string) || '';
    if (Array.isArray(type)) {
      type.forEach(t => schemaTypes.add(t));
    } else if (type) {
      schemaTypes.add(type);
    }
  });

  // Also check microdata types
  microdataItems.each((_, el) => {
    const itemtype = $(el).attr('itemtype') || '';
    const typeName = itemtype.split('/').pop() || '';
    if (typeName) schemaTypes.add(typeName);
  });

  if (schemaTypes.size > 0) {
    checks.push({ name: 'Schema Types Detected', status: 'pass', message: `Types: ${Array.from(schemaTypes).join(', ')}.`, category: CAT, weight: 3, score: 3 });
  }

  // ── Rich result eligible types ──
  const richResultTypes = ['Article', 'NewsArticle', 'BlogPosting', 'Product', 'FAQPage', 'HowTo', 'Recipe', 'Event', 'LocalBusiness', 'Organization', 'WebSite', 'VideoObject', 'BreadcrumbList', 'Review', 'AggregateRating', 'JobPosting', 'Course', 'SoftwareApplication'];
  const foundRichTypes = richResultTypes.filter(t => schemaTypes.has(t));

  if (foundRichTypes.length > 0) {
    checks.push({ name: 'Rich Result Eligible', status: 'pass', message: `Rich result eligible schemas: ${foundRichTypes.join(', ')}.`, category: CAT, weight: 5, score: 5 });
  } else if (totalStructuredData > 0) {
    checks.push({ name: 'Rich Result Eligible', status: 'warning', message: 'Structured data found but no rich result eligible types.', tip: 'Add schemas like Article, Product, FAQPage, HowTo, or Organization to qualify for Google rich results (stars, images, FAQs in SERPs).', category: CAT, weight: 5, score: 1 });
  }

  // ── Breadcrumb schema ──
  const hasBreadcrumb = schemaTypes.has('BreadcrumbList') || $('[itemtype*="BreadcrumbList"]').length > 0 || $('nav[aria-label*="breadcrumb"], .breadcrumb, .breadcrumbs, [class*="breadcrumb"]').length > 0;
  if (hasBreadcrumb) {
    checks.push({ name: 'Breadcrumb Markup', status: 'pass', message: 'Breadcrumb navigation/schema found.', category: CAT, weight: 3, score: 3 });
  } else {
    checks.push({ name: 'Breadcrumb Markup', status: 'warning', message: 'No breadcrumb navigation or BreadcrumbList schema found.', tip: 'Add breadcrumb navigation with BreadcrumbList schema. It helps users and search engines understand your site hierarchy and enhances SERPs.', category: CAT, weight: 3, score: 0 });
  }

  // ── Organization/WebSite schema (homepage) ──
  const hasOrgOrWebsite = schemaTypes.has('Organization') || schemaTypes.has('WebSite') || schemaTypes.has('LocalBusiness');
  if (hasOrgOrWebsite) {
    checks.push({ name: 'Entity Schema', status: 'pass', message: `Entity schema found: ${['Organization', 'WebSite', 'LocalBusiness'].filter(t => schemaTypes.has(t)).join(', ')}.`, category: CAT, weight: 3, score: 3 });
  }

  // ── FAQ schema ──
  const hasFAQ = schemaTypes.has('FAQPage');
  const hasQAHeadings = $('h2, h3').filter((_, el) => /\?$/.test($(el).text().trim())).length >= 2;
  if (hasQAHeadings && !hasFAQ) {
    checks.push({ name: 'FAQ Schema', status: 'warning', message: 'Q&A content detected but no FAQPage schema markup.', tip: 'Add FAQPage schema to your Q&A content. FAQ-marked pages are 60% more likely to be featured in search and 3.2x more likely in AI Overviews.', category: CAT, weight: 4, score: 0 });
  } else if (hasFAQ) {
    checks.push({ name: 'FAQ Schema', status: 'pass', message: 'FAQPage schema markup found.', category: CAT, weight: 4, score: 4 });
  }

  // ── Author schema ──
  const hasAuthor = jsonLdBlocks.some(b => b.author) || $('[itemprop="author"]').length > 0;
  if (hasAuthor) {
    checks.push({ name: 'Author Information', status: 'pass', message: 'Author information found in structured data.', category: CAT, weight: 3, score: 3 });
  }

  return checks;
}
