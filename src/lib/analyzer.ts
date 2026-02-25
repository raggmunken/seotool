import * as cheerio from 'cheerio';
import type { CheckResult, PageData, CategoryResult, SeoAnalysisResult } from './types';

// ─── Meta Tags Analysis ────────────────────────────────────────────────
function analyzeMetaTags($: cheerio.CheerioAPI, pageData: PageData): CheckResult[] {
  const checks: CheckResult[] = [];
  const cat = 'Meta Tags';

  // Title tag
  const title = $('title').text().trim();
  if (!title) {
    checks.push({ name: 'Title Tag', status: 'fail', message: 'Missing <title> tag.', tip: 'Add a unique, descriptive <title> tag between 30-60 characters. It\'s the most important on-page SEO element.', category: cat, weight: 10, score: 0 });
  } else if (title.length < 30) {
    checks.push({ name: 'Title Tag', status: 'warning', message: `Title is too short (${title.length} chars). Aim for 30-60 characters.`, tip: 'Expand your title with relevant keywords. Short titles miss ranking opportunities.', category: cat, weight: 10, score: 5 });
  } else if (title.length > 60) {
    checks.push({ name: 'Title Tag', status: 'warning', message: `Title is too long (${title.length} chars). It may be truncated in search results.`, tip: 'Keep your title under 60 characters so it displays fully in Google search results.', category: cat, weight: 10, score: 6 });
  } else {
    checks.push({ name: 'Title Tag', status: 'pass', message: `Title tag is good (${title.length} chars): "${title.substring(0, 60)}${title.length > 60 ? '...' : ''}"`, category: cat, weight: 10, score: 10 });
  }

  // Meta description
  const metaDesc = $('meta[name="description"]').attr('content')?.trim() || '';
  if (!metaDesc) {
    checks.push({ name: 'Meta Description', status: 'fail', message: 'Missing meta description.', tip: 'Add a compelling meta description (120-160 chars) that summarizes the page and includes target keywords.', category: cat, weight: 8, score: 0 });
  } else if (metaDesc.length < 120) {
    checks.push({ name: 'Meta Description', status: 'warning', message: `Meta description is short (${metaDesc.length} chars). Aim for 120-160 characters.`, tip: 'Expand your description to better sell the page in search results. Use action words and include your primary keyword.', category: cat, weight: 8, score: 4 });
  } else if (metaDesc.length > 160) {
    checks.push({ name: 'Meta Description', status: 'warning', message: `Meta description may be truncated (${metaDesc.length} chars).`, tip: 'Keep the description under 160 characters. Put the most important info in the first 120 characters.', category: cat, weight: 8, score: 5 });
  } else {
    checks.push({ name: 'Meta Description', status: 'pass', message: `Meta description is good (${metaDesc.length} chars).`, category: cat, weight: 8, score: 8 });
  }

  // Viewport meta
  const viewport = $('meta[name="viewport"]').attr('content') || '';
  if (!viewport) {
    checks.push({ name: 'Viewport Meta', status: 'fail', message: 'Missing viewport meta tag. Page may not be mobile-friendly.', tip: 'Add <meta name="viewport" content="width=device-width, initial-scale=1"> for mobile responsiveness.', category: cat, weight: 6, score: 0 });
  } else {
    checks.push({ name: 'Viewport Meta', status: 'pass', message: 'Viewport meta tag is present.', category: cat, weight: 6, score: 6 });
  }

  // Charset
  const charset = $('meta[charset]').length > 0 || $('meta[http-equiv="Content-Type"]').length > 0;
  if (!charset) {
    checks.push({ name: 'Charset Declaration', status: 'warning', message: 'No charset declaration found.', tip: 'Add <meta charset="UTF-8"> to ensure proper character encoding.', category: cat, weight: 3, score: 0 });
  } else {
    checks.push({ name: 'Charset Declaration', status: 'pass', message: 'Charset is declared.', category: cat, weight: 3, score: 3 });
  }

  // Robots meta
  const robotsMeta = $('meta[name="robots"]').attr('content') || '';
  if (robotsMeta.includes('noindex')) {
    checks.push({ name: 'Robots Meta', status: 'fail', message: 'Page is set to noindex — it will NOT appear in search engines.', tip: 'Remove noindex if you want this page to be found in Google search results.', category: cat, weight: 8, score: 0 });
  } else {
    checks.push({ name: 'Robots Meta', status: 'pass', message: 'Page is indexable by search engines.', category: cat, weight: 8, score: 8 });
  }

  // Language attribute
  const lang = $('html').attr('lang') || '';
  if (!lang) {
    checks.push({ name: 'Language Attribute', status: 'warning', message: 'Missing lang attribute on <html> tag.', tip: 'Add lang="en" (or your language) to <html> to help search engines understand the page language.', category: cat, weight: 3, score: 0 });
  } else {
    checks.push({ name: 'Language Attribute', status: 'pass', message: `Language is set to "${lang}".`, category: cat, weight: 3, score: 3 });
  }

  return checks;
}

// ─── Heading Structure Analysis ────────────────────────────────────────
function analyzeHeadings($: cheerio.CheerioAPI): CheckResult[] {
  const checks: CheckResult[] = [];
  const cat = 'Headings';

  const h1s = $('h1');
  if (h1s.length === 0) {
    checks.push({ name: 'H1 Tag', status: 'fail', message: 'No H1 heading found.', tip: 'Add exactly one H1 tag with your primary keyword. The H1 is the main heading of your page.', category: cat, weight: 8, score: 0 });
  } else if (h1s.length > 1) {
    checks.push({ name: 'H1 Tag', status: 'warning', message: `Multiple H1 tags found (${h1s.length}). Use only one.`, tip: 'Use a single H1 for your main topic. Use H2-H6 for subtopics.', category: cat, weight: 8, score: 4 });
  } else {
    const h1Text = h1s.first().text().trim();
    checks.push({ name: 'H1 Tag', status: 'pass', message: `H1 is present: "${h1Text.substring(0, 80)}${h1Text.length > 80 ? '...' : ''}"`, category: cat, weight: 8, score: 8 });
  }

  // H2 tags
  const h2s = $('h2');
  if (h2s.length === 0) {
    checks.push({ name: 'H2 Subheadings', status: 'warning', message: 'No H2 subheadings found.', tip: 'Use H2 tags to break content into sections. This helps both users and search engines understand your page structure.', category: cat, weight: 5, score: 0 });
  } else {
    checks.push({ name: 'H2 Subheadings', status: 'pass', message: `${h2s.length} H2 subheading(s) found.`, category: cat, weight: 5, score: 5 });
  }

  // Heading hierarchy
  const headingLevels: number[] = [];
  $('h1, h2, h3, h4, h5, h6').each((_, el) => {
    const tag = (el as unknown as { tagName: string }).tagName.toLowerCase();
    headingLevels.push(parseInt(tag.charAt(1)));
  });

  let hasSkippedLevel = false;
  for (let i = 1; i < headingLevels.length; i++) {
    if (headingLevels[i] - headingLevels[i - 1] > 1) {
      hasSkippedLevel = true;
      break;
    }
  }

  if (hasSkippedLevel) {
    checks.push({ name: 'Heading Hierarchy', status: 'warning', message: 'Heading levels are skipped (e.g., H1 → H3). Use a proper hierarchy.', tip: 'Follow a logical heading order: H1 → H2 → H3. Don\'t skip levels. This improves accessibility and SEO.', category: cat, weight: 4, score: 1 });
  } else if (headingLevels.length > 0) {
    checks.push({ name: 'Heading Hierarchy', status: 'pass', message: 'Heading hierarchy is properly structured.', category: cat, weight: 4, score: 4 });
  }

  return checks;
}

// ─── Image Analysis ────────────────────────────────────────────────────
function analyzeImages($: cheerio.CheerioAPI): CheckResult[] {
  const checks: CheckResult[] = [];
  const cat = 'Images';

  const images = $('img');
  const totalImages = images.length;

  if (totalImages === 0) {
    checks.push({ name: 'Images Present', status: 'warning', message: 'No images found on the page.', tip: 'Add relevant images to make content more engaging. Images can also rank in Google Image search.', category: cat, weight: 2, score: 1 });
    return checks;
  }

  // Alt attribute check
  let missingAlt = 0;
  let emptyAlt = 0;
  images.each((_, el) => {
    const alt = $(el).attr('alt');
    if (alt === undefined) missingAlt++;
    else if (alt.trim() === '') emptyAlt++;
  });

  if (missingAlt > 0) {
    checks.push({ name: 'Image Alt Attributes', status: 'fail', message: `${missingAlt} of ${totalImages} images missing alt attribute.`, tip: 'Add descriptive alt text to every image. This helps SEO, accessibility, and shows when images fail to load.', category: cat, weight: 7, score: Math.round(7 * (1 - missingAlt / totalImages)) });
  } else if (emptyAlt > totalImages * 0.3) {
    checks.push({ name: 'Image Alt Attributes', status: 'warning', message: `${emptyAlt} of ${totalImages} images have empty alt text.`, tip: 'Use descriptive alt text that includes relevant keywords. Only decorative images should have empty alt.', category: cat, weight: 7, score: 4 });
  } else {
    checks.push({ name: 'Image Alt Attributes', status: 'pass', message: `All ${totalImages} images have alt attributes.`, category: cat, weight: 7, score: 7 });
  }

  // Large image filenames (heuristic)
  let descriptiveNames = 0;
  images.each((_, el) => {
    const src = $(el).attr('src') || '';
    const filename = src.split('/').pop()?.split('?')[0] || '';
    if (filename && !/^(img|image|photo|pic|screenshot|untitled|\d+)/i.test(filename) && filename.length > 3) {
      descriptiveNames++;
    }
  });

  const nameRatio = totalImages > 0 ? descriptiveNames / totalImages : 0;
  if (nameRatio < 0.5) {
    checks.push({ name: 'Image File Names', status: 'warning', message: 'Many images have generic file names.', tip: 'Use descriptive, keyword-rich file names (e.g., "blue-running-shoes.jpg" instead of "IMG_1234.jpg").', category: cat, weight: 3, score: 1 });
  } else {
    checks.push({ name: 'Image File Names', status: 'pass', message: 'Most images have descriptive file names.', category: cat, weight: 3, score: 3 });
  }

  return checks;
}

// ─── Link Analysis ─────────────────────────────────────────────────────
function analyzeLinks($: cheerio.CheerioAPI, pageData: PageData): CheckResult[] {
  const checks: CheckResult[] = [];
  const cat = 'Links';

  const links = $('a[href]');
  const totalLinks = links.length;

  if (totalLinks === 0) {
    checks.push({ name: 'Links Present', status: 'warning', message: 'No links found on the page.', tip: 'Add internal links to other pages on your site and external links to authoritative sources.', category: cat, weight: 5, score: 0 });
    return checks;
  }

  let internalLinks = 0;
  let externalLinks = 0;
  let emptyAnchors = 0;
  let nofollowCount = 0;
  const pageHost = new URL(pageData.url).hostname;

  links.each((_, el) => {
    const href = $(el).attr('href') || '';
    const text = $(el).text().trim();
    const rel = $(el).attr('rel') || '';

    if (text === '' && !$(el).find('img').length) emptyAnchors++;
    if (rel.includes('nofollow')) nofollowCount++;

    try {
      if (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) {
        return;
      }
      const linkUrl = new URL(href, pageData.url);
      if (linkUrl.hostname === pageHost) {
        internalLinks++;
      } else {
        externalLinks++;
      }
    } catch {
      internalLinks++; // relative links
    }
  });

  // Internal links
  if (internalLinks === 0) {
    checks.push({ name: 'Internal Links', status: 'warning', message: 'No internal links found.', tip: 'Add internal links to help search engines discover and understand your site structure.', category: cat, weight: 5, score: 0 });
  } else {
    checks.push({ name: 'Internal Links', status: 'pass', message: `${internalLinks} internal link(s) found.`, category: cat, weight: 5, score: 5 });
  }

  // External links
  if (externalLinks === 0) {
    checks.push({ name: 'External Links', status: 'warning', message: 'No external links found.', tip: 'Link to reputable external sources. It signals to Google that your content is well-researched.', category: cat, weight: 3, score: 1 });
  } else {
    checks.push({ name: 'External Links', status: 'pass', message: `${externalLinks} external link(s) found.`, category: cat, weight: 3, score: 3 });
  }

  // Empty anchor text
  if (emptyAnchors > 0) {
    checks.push({ name: 'Link Anchor Text', status: 'warning', message: `${emptyAnchors} link(s) with empty anchor text.`, tip: 'Use descriptive anchor text for all links. Avoid "click here" — use keywords that describe the linked page.', category: cat, weight: 4, score: 2 });
  } else {
    checks.push({ name: 'Link Anchor Text', status: 'pass', message: 'All links have descriptive anchor text.', category: cat, weight: 4, score: 4 });
  }

  return checks;
}

// ─── Social & Open Graph Analysis ──────────────────────────────────────
function analyzeSocial($: cheerio.CheerioAPI): CheckResult[] {
  const checks: CheckResult[] = [];
  const cat = 'Social & Open Graph';

  // Open Graph tags
  const ogTitle = $('meta[property="og:title"]').attr('content');
  const ogDesc = $('meta[property="og:description"]').attr('content');
  const ogImage = $('meta[property="og:image"]').attr('content');
  const ogType = $('meta[property="og:type"]').attr('content');

  let ogScore = 0;
  const ogMissing: string[] = [];
  if (ogTitle) ogScore += 2; else ogMissing.push('og:title');
  if (ogDesc) ogScore += 2; else ogMissing.push('og:description');
  if (ogImage) ogScore += 2; else ogMissing.push('og:image');
  if (ogType) ogScore += 1; else ogMissing.push('og:type');

  if (ogMissing.length === 0) {
    checks.push({ name: 'Open Graph Tags', status: 'pass', message: 'All essential Open Graph tags are present.', category: cat, weight: 7, score: 7 });
  } else if (ogMissing.length <= 2) {
    checks.push({ name: 'Open Graph Tags', status: 'warning', message: `Missing OG tags: ${ogMissing.join(', ')}`, tip: 'Add the missing Open Graph tags so your page looks great when shared on Facebook, LinkedIn, etc.', category: cat, weight: 7, score: ogScore });
  } else {
    checks.push({ name: 'Open Graph Tags', status: 'fail', message: 'Most Open Graph tags are missing.', tip: 'Add og:title, og:description, og:image, and og:type meta tags. These control how your page appears when shared on social media.', category: cat, weight: 7, score: ogScore });
  }

  // Twitter Card tags
  const twitterCard = $('meta[name="twitter:card"]').attr('content');
  const twitterTitle = $('meta[name="twitter:title"]').attr('content');
  if (twitterCard) {
    checks.push({ name: 'Twitter Card', status: 'pass', message: `Twitter card is set (${twitterCard}).`, category: cat, weight: 4, score: 4 });
  } else {
    checks.push({ name: 'Twitter Card', status: 'warning', message: 'No Twitter Card meta tags found.', tip: 'Add <meta name="twitter:card" content="summary_large_image"> for better X/Twitter sharing.', category: cat, weight: 4, score: 0 });
  }

  return checks;
}

// ─── Technical SEO Analysis ────────────────────────────────────────────
function analyzeTechnical($: cheerio.CheerioAPI, pageData: PageData): CheckResult[] {
  const checks: CheckResult[] = [];
  const cat = 'Technical SEO';

  // HTTPS
  if (pageData.isHttps) {
    checks.push({ name: 'HTTPS', status: 'pass', message: 'Page is served over HTTPS.', category: cat, weight: 8, score: 8 });
  } else {
    checks.push({ name: 'HTTPS', status: 'fail', message: 'Page is NOT served over HTTPS.', tip: 'Switch to HTTPS immediately. Google uses it as a ranking signal and browsers flag HTTP sites as "Not Secure".', category: cat, weight: 8, score: 0 });
  }

  // Canonical link
  const canonical = $('link[rel="canonical"]').attr('href');
  if (canonical) {
    checks.push({ name: 'Canonical URL', status: 'pass', message: `Canonical URL is set: ${canonical.substring(0, 60)}...`, category: cat, weight: 6, score: 6 });
  } else {
    checks.push({ name: 'Canonical URL', status: 'warning', message: 'No canonical URL specified.', tip: 'Add <link rel="canonical" href="..."> to prevent duplicate content issues and consolidate ranking signals.', category: cat, weight: 6, score: 0 });
  }

  // Response time
  if (pageData.responseTime < 1000) {
    checks.push({ name: 'Server Response Time', status: 'pass', message: `Server responded in ${pageData.responseTime}ms.`, category: cat, weight: 5, score: 5 });
  } else if (pageData.responseTime < 3000) {
    checks.push({ name: 'Server Response Time', status: 'warning', message: `Server response is slow (${pageData.responseTime}ms).`, tip: 'Aim for under 1 second response time. Consider server optimization, caching, or a CDN.', category: cat, weight: 5, score: 3 });
  } else {
    checks.push({ name: 'Server Response Time', status: 'fail', message: `Server response is very slow (${pageData.responseTime}ms).`, tip: 'Your server is taking too long to respond. Check server resources, database queries, and consider upgrading hosting.', category: cat, weight: 5, score: 1 });
  }

  // Status code
  if (pageData.statusCode === 200) {
    checks.push({ name: 'HTTP Status Code', status: 'pass', message: 'Page returns 200 OK.', category: cat, weight: 5, score: 5 });
  } else if (pageData.statusCode >= 300 && pageData.statusCode < 400) {
    checks.push({ name: 'HTTP Status Code', status: 'warning', message: `Page redirects (${pageData.statusCode}).`, tip: 'Redirects add latency. Update internal links to point directly to the final URL.', category: cat, weight: 5, score: 3 });
  } else {
    checks.push({ name: 'HTTP Status Code', status: 'fail', message: `Page returns error status ${pageData.statusCode}.`, tip: 'Fix the server error. Pages with error status codes will be dropped from search results.', category: cat, weight: 5, score: 0 });
  }

  // Structured data / Schema.org
  const jsonLd = $('script[type="application/ld+json"]');
  if (jsonLd.length > 0) {
    checks.push({ name: 'Structured Data', status: 'pass', message: `${jsonLd.length} JSON-LD structured data block(s) found.`, category: cat, weight: 5, score: 5 });
  } else {
    const hasMicrodata = $('[itemscope]').length > 0;
    if (hasMicrodata) {
      checks.push({ name: 'Structured Data', status: 'pass', message: 'Microdata structured data found.', category: cat, weight: 5, score: 5 });
    } else {
      checks.push({ name: 'Structured Data', status: 'warning', message: 'No structured data (JSON-LD or Microdata) found.', tip: 'Add Schema.org structured data to help Google understand your content and display rich snippets in search results.', category: cat, weight: 5, score: 0 });
    }
  }

  // Favicon
  const favicon = $('link[rel="icon"], link[rel="shortcut icon"]');
  if (favicon.length > 0) {
    checks.push({ name: 'Favicon', status: 'pass', message: 'Favicon is configured.', category: cat, weight: 2, score: 2 });
  } else {
    checks.push({ name: 'Favicon', status: 'warning', message: 'No favicon found.', tip: 'Add a favicon for brand recognition in browser tabs and bookmarks.', category: cat, weight: 2, score: 0 });
  }

  return checks;
}

// ─── Content Analysis ──────────────────────────────────────────────────
function analyzeContent($: cheerio.CheerioAPI): CheckResult[] {
  const checks: CheckResult[] = [];
  const cat = 'Content';

  // Remove script and style elements for text analysis
  const bodyClone = $('body').clone();
  bodyClone.find('script, style, noscript').remove();
  const bodyText = bodyClone.text().replace(/\s+/g, ' ').trim();
  const wordCount = bodyText.split(/\s+/).filter(w => w.length > 0).length;

  // Word count
  if (wordCount < 100) {
    checks.push({ name: 'Content Length', status: 'fail', message: `Very thin content (${wordCount} words).`, tip: 'Pages with less than 300 words are considered thin content. Aim for 600+ words on important pages.', category: cat, weight: 7, score: 1 });
  } else if (wordCount < 300) {
    checks.push({ name: 'Content Length', status: 'warning', message: `Content is short (${wordCount} words).`, tip: 'Expand your content to at least 600 words. Longer, comprehensive content tends to rank better.', category: cat, weight: 7, score: 3 });
  } else if (wordCount < 600) {
    checks.push({ name: 'Content Length', status: 'warning', message: `Content has ${wordCount} words. Consider adding more depth.`, tip: 'For competitive topics, aim for 1000+ words. Cover the topic thoroughly to outrank competitors.', category: cat, weight: 7, score: 5 });
  } else {
    checks.push({ name: 'Content Length', status: 'pass', message: `Good content length (${wordCount} words).`, category: cat, weight: 7, score: 7 });
  }

  // Check for paragraphs
  const paragraphs = $('p').filter((_, el) => $(el).text().trim().length > 20);
  if (paragraphs.length === 0) {
    checks.push({ name: 'Content Structure', status: 'warning', message: 'No proper paragraph content found.', tip: 'Structure your content with proper <p> tags. Well-structured content is easier for Google to parse.', category: cat, weight: 4, score: 0 });
  } else {
    checks.push({ name: 'Content Structure', status: 'pass', message: `${paragraphs.length} content paragraph(s) found.`, category: cat, weight: 4, score: 4 });
  }

  // Check for lists (good for featured snippets)
  const lists = $('ul, ol');
  if (lists.length > 0) {
    checks.push({ name: 'Lists', status: 'pass', message: `${lists.length} list(s) found. Good for featured snippets.`, category: cat, weight: 2, score: 2 });
  } else {
    checks.push({ name: 'Lists', status: 'warning', message: 'No lists found on the page.', tip: 'Add ordered or unordered lists where appropriate. Lists can help you win featured snippet positions in Google.', category: cat, weight: 2, score: 0 });
  }

  // Check for bold/strong text (keyword emphasis)
  const strongText = $('strong, b');
  if (strongText.length > 0) {
    checks.push({ name: 'Text Emphasis', status: 'pass', message: 'Bold/strong text is used for emphasis.', category: cat, weight: 2, score: 2 });
  } else {
    checks.push({ name: 'Text Emphasis', status: 'warning', message: 'No bold/strong text found.', tip: 'Use <strong> tags to emphasize important keywords. This gives a minor SEO signal.', category: cat, weight: 2, score: 0 });
  }

  return checks;
}

// ─── Performance Hints ─────────────────────────────────────────────────
function analyzePerformance($: cheerio.CheerioAPI, pageData: PageData): CheckResult[] {
  const checks: CheckResult[] = [];
  const cat = 'Performance';

  // HTML size
  const htmlSize = new Blob([pageData.html]).size;
  const htmlSizeKb = Math.round(htmlSize / 1024);
  if (htmlSizeKb > 500) {
    checks.push({ name: 'HTML Size', status: 'fail', message: `HTML is very large (${htmlSizeKb}KB).`, tip: 'Reduce HTML size by removing inline styles/scripts, minifying HTML, and reducing DOM elements.', category: cat, weight: 4, score: 1 });
  } else if (htmlSizeKb > 200) {
    checks.push({ name: 'HTML Size', status: 'warning', message: `HTML is somewhat large (${htmlSizeKb}KB).`, tip: 'Consider reducing DOM size. Remove unnecessary wrappers and inline content.', category: cat, weight: 4, score: 2 });
  } else {
    checks.push({ name: 'HTML Size', status: 'pass', message: `HTML size is good (${htmlSizeKb}KB).`, category: cat, weight: 4, score: 4 });
  }

  // Inline CSS
  const inlineStyles = $('[style]').length;
  if (inlineStyles > 20) {
    checks.push({ name: 'Inline Styles', status: 'warning', message: `${inlineStyles} elements with inline styles found.`, tip: 'Move inline styles to external CSS files for better caching and maintainability.', category: cat, weight: 3, score: 1 });
  } else {
    checks.push({ name: 'Inline Styles', status: 'pass', message: 'Minimal inline styles used.', category: cat, weight: 3, score: 3 });
  }

  // Render-blocking scripts in head
  const blockingScripts = $('head script:not([async]):not([defer]):not([type="application/ld+json"])');
  if (blockingScripts.length > 3) {
    checks.push({ name: 'Render-Blocking Scripts', status: 'warning', message: `${blockingScripts.length} potentially render-blocking scripts in <head>.`, tip: 'Add async or defer attributes to non-critical scripts, or move them to the bottom of <body>.', category: cat, weight: 4, score: 1 });
  } else {
    checks.push({ name: 'Render-Blocking Scripts', status: 'pass', message: 'Script loading appears optimized.', category: cat, weight: 4, score: 4 });
  }

  // Image lazy loading
  const images = $('img');
  const lazyImages = $('img[loading="lazy"]');
  if (images.length > 5 && lazyImages.length === 0) {
    checks.push({ name: 'Image Lazy Loading', status: 'warning', message: `${images.length} images found but none use lazy loading.`, tip: 'Add loading="lazy" to below-the-fold images to improve page load speed.', category: cat, weight: 3, score: 0 });
  } else if (images.length > 0) {
    checks.push({ name: 'Image Lazy Loading', status: 'pass', message: 'Images use lazy loading.', category: cat, weight: 3, score: 3 });
  }

  return checks;
}

// ─── Scoring & Assembly ────────────────────────────────────────────────
function calculateGrade(score: number): string {
  if (score >= 90) return 'A+';
  if (score >= 80) return 'A';
  if (score >= 70) return 'B';
  if (score >= 60) return 'C';
  if (score >= 50) return 'D';
  return 'F';
}

function groupByCategory(checks: CheckResult[]): CategoryResult[] {
  const categoryMap = new Map<string, CheckResult[]>();
  for (const check of checks) {
    const existing = categoryMap.get(check.category) || [];
    existing.push(check);
    categoryMap.set(check.category, existing);
  }

  return Array.from(categoryMap.entries()).map(([name, categoryChecks]) => {
    const maxScore = categoryChecks.reduce((sum, c) => sum + c.weight, 0);
    const score = categoryChecks.reduce((sum, c) => sum + c.score, 0);
    return {
      name,
      score,
      maxScore,
      percentage: maxScore > 0 ? Math.round((score / maxScore) * 100) : 100,
      checks: categoryChecks,
    };
  });
}

function generateSummary(categories: CategoryResult[], overallScore: number): string {
  const weakest = [...categories].sort((a, b) => a.percentage - b.percentage);
  const failedChecks = categories.flatMap(c => c.checks).filter(c => c.status === 'fail');

  if (overallScore >= 90) {
    return 'Excellent! Your page is well-optimized for search engines. Keep up the great work.';
  }
  if (overallScore >= 70) {
    const area = weakest[0]?.name || 'some areas';
    return `Good overall SEO, but "${area}" needs attention. Fix ${failedChecks.length} critical issue(s) to improve your ranking.`;
  }
  if (overallScore >= 50) {
    return `Your page has several SEO issues. Focus on "${weakest[0]?.name}" and "${weakest[1]?.name}" first. ${failedChecks.length} critical fix(es) needed.`;
  }
  return `Your page needs significant SEO improvements. ${failedChecks.length} critical issues found across multiple categories. Start with the basics: title tags, meta descriptions, and headings.`;
}

// ─── Main Analysis Function ────────────────────────────────────────────
export async function analyzeSeo(pageData: PageData): Promise<SeoAnalysisResult> {
  const $ = cheerio.load(pageData.html);

  const allChecks = [
    ...analyzeMetaTags($, pageData),
    ...analyzeHeadings($),
    ...analyzeImages($),
    ...analyzeLinks($, pageData),
    ...analyzeSocial($),
    ...analyzeTechnical($, pageData),
    ...analyzeContent($),
    ...analyzePerformance($, pageData),
  ];

  const categories = groupByCategory(allChecks);

  const totalMaxScore = allChecks.reduce((sum, c) => sum + c.weight, 0);
  const totalScore = allChecks.reduce((sum, c) => sum + c.score, 0);
  const overallScore = totalMaxScore > 0 ? Math.round((totalScore / totalMaxScore) * 100) : 0;

  return {
    url: pageData.url,
    fetchedAt: new Date().toISOString(),
    overallScore,
    grade: calculateGrade(overallScore),
    categories,
    summary: generateSummary(categories, overallScore),
  };
}
