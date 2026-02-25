import type { CheerioAPI } from 'cheerio';
import type { CheckResult } from '../types';

const CAT = 'Social & Open Graph';

export function analyzeSocial($: CheerioAPI): CheckResult[] {
  const checks: CheckResult[] = [];

  // ── Open Graph core tags ──
  const ogTitle = $('meta[property="og:title"]').attr('content');
  const ogDesc = $('meta[property="og:description"]').attr('content');
  const ogImage = $('meta[property="og:image"]').attr('content');
  const ogType = $('meta[property="og:type"]').attr('content');
  const ogUrl = $('meta[property="og:url"]').attr('content');
  const ogSiteName = $('meta[property="og:site_name"]').attr('content');

  const ogMissing: string[] = [];
  let ogScore = 0;
  if (ogTitle) ogScore += 2; else ogMissing.push('og:title');
  if (ogDesc) ogScore += 2; else ogMissing.push('og:description');
  if (ogImage) ogScore += 2; else ogMissing.push('og:image');
  if (ogUrl) ogScore += 1; else ogMissing.push('og:url');
  if (ogType) ogScore += 1; else ogMissing.push('og:type');
  if (ogSiteName) ogScore += 1; else ogMissing.push('og:site_name');

  if (ogMissing.length === 0) {
    checks.push({ name: 'Open Graph Tags', status: 'pass', message: 'All essential Open Graph tags present.', category: CAT, weight: 8, score: 8 });
  } else if (ogMissing.length <= 2) {
    checks.push({ name: 'Open Graph Tags', status: 'warning', message: `Missing: ${ogMissing.join(', ')}`, tip: 'Add the missing OG tags. Bing uses social signals as a direct ranking factor, so optimizing social previews matters more than you think.', category: CAT, weight: 8, score: Math.min(ogScore, 8) });
  } else {
    checks.push({ name: 'Open Graph Tags', status: 'fail', message: `Missing ${ogMissing.length} OG tags: ${ogMissing.join(', ')}`, tip: 'Add og:title, og:description, og:image, og:url, og:type, and og:site_name. These control how your page appears when shared on Facebook, LinkedIn, and other platforms.', category: CAT, weight: 8, score: Math.min(ogScore, 8) });
  }

  // ── OG image dimensions ──
  const ogImgWidth = $('meta[property="og:image:width"]').attr('content');
  const ogImgHeight = $('meta[property="og:image:height"]').attr('content');
  if (ogImage && (!ogImgWidth || !ogImgHeight)) {
    checks.push({ name: 'OG Image Dimensions', status: 'warning', message: 'og:image found but og:image:width/height missing.', tip: 'Add og:image:width (1200) and og:image:height (630) for optimal social sharing. Without dimensions, platforms may crop your image incorrectly.', category: CAT, weight: 2, score: 0 });
  } else if (ogImage) {
    checks.push({ name: 'OG Image Dimensions', status: 'pass', message: `OG image dimensions specified (${ogImgWidth}x${ogImgHeight}).`, category: CAT, weight: 2, score: 2 });
  }

  // ── OG article metadata ──
  const ogArticlePublished = $('meta[property="article:published_time"]').attr('content');
  const ogArticleModified = $('meta[property="article:modified_time"]').attr('content');
  const ogArticleAuthor = $('meta[property="article:author"]').attr('content');
  if (ogType === 'article') {
    const articleMeta: string[] = [];
    if (ogArticlePublished) articleMeta.push('published_time');
    if (ogArticleModified) articleMeta.push('modified_time');
    if (ogArticleAuthor) articleMeta.push('author');
    if (articleMeta.length < 2) {
      checks.push({ name: 'Article OG Metadata', status: 'warning', message: `Article page missing article metadata: only has ${articleMeta.join(', ') || 'none'}.`, tip: 'Add article:published_time, article:modified_time, and article:author meta tags for articles. Helps search engines and AI understand content freshness and authorship.', category: CAT, weight: 3, score: 1 });
    } else {
      checks.push({ name: 'Article OG Metadata', status: 'pass', message: `Article metadata present: ${articleMeta.join(', ')}.`, category: CAT, weight: 3, score: 3 });
    }
  }

  // ── Twitter Card tags ──
  const twitterCard = $('meta[name="twitter:card"]').attr('content');
  const twitterSite = $('meta[name="twitter:site"]').attr('content');
  const twitterImage = $('meta[name="twitter:image"]').attr('content');

  if (!twitterCard) {
    checks.push({ name: 'Twitter/X Card', status: 'warning', message: 'No Twitter Card meta tags found.', tip: 'Add <meta name="twitter:card" content="summary_large_image"> for rich previews on X/Twitter. Also add twitter:site and twitter:image.', category: CAT, weight: 4, score: 0 });
  } else {
    let twScore = 2;
    if (twitterSite) twScore += 1;
    if (twitterImage || ogImage) twScore += 1;
    checks.push({ name: 'Twitter/X Card', status: 'pass', message: `Twitter card set: ${twitterCard}${twitterSite ? ` @${twitterSite}` : ''}.`, category: CAT, weight: 4, score: twScore });
  }

  // ── OG locale ──
  const ogLocale = $('meta[property="og:locale"]').attr('content');
  if (!ogLocale) {
    checks.push({ name: 'OG Locale', status: 'warning', message: 'Missing og:locale tag.', tip: 'Add og:locale (e.g., "en_US") to specify the content language for social platforms.', category: CAT, weight: 2, score: 0 });
  } else {
    checks.push({ name: 'OG Locale', status: 'pass', message: `OG locale: ${ogLocale}.`, category: CAT, weight: 2, score: 2 });
  }

  return checks;
}
