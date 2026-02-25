import type { CheerioAPI } from 'cheerio';
import type { CheckResult, PageData } from '../types';

const CAT = 'Keyword Optimization';

export function analyzeKeyword($: CheerioAPI, pageData: PageData): CheckResult[] {
  const keyword = pageData.keyword;
  if (!keyword) return [];

  const checks: CheckResult[] = [];
  const kw = keyword.toLowerCase();

  // ── Keyword in title ──
  const title = $('title').text().trim().toLowerCase();
  if (title.includes(kw)) {
    const startsWithKw = title.startsWith(kw) || title.indexOf(kw) < 15;
    if (startsWithKw) {
      checks.push({ name: 'Keyword in Title (Early)', status: 'pass', message: `Keyword "${keyword}" appears near the beginning of the title.`, category: CAT, weight: 9, score: 9 });
    } else {
      checks.push({ name: 'Keyword in Title', status: 'pass', message: `Keyword "${keyword}" found in title.`, category: CAT, weight: 9, score: 7 });
    }
  } else {
    checks.push({ name: 'Keyword in Title', status: 'fail', message: `Keyword "${keyword}" not found in the title tag.`, tip: 'Include your primary keyword in the <title> tag, preferably near the beginning. This is the strongest on-page ranking signal for both Google and Bing.', category: CAT, weight: 9, score: 0 });
  }

  // ── Keyword in meta description ──
  const metaDesc = ($('meta[name="description"]').attr('content') || '').toLowerCase();
  if (metaDesc.includes(kw)) {
    checks.push({ name: 'Keyword in Meta Description', status: 'pass', message: `Keyword found in meta description.`, category: CAT, weight: 6, score: 6 });
  } else {
    checks.push({ name: 'Keyword in Meta Description', status: 'warning', message: `Keyword "${keyword}" not in meta description.`, tip: 'Include the keyword in your meta description. Bing uses meta descriptions as a direct ranking factor with exact-match keyword matching.', category: CAT, weight: 6, score: 0 });
  }

  // ── Keyword in H1 ──
  const h1Text = $('h1').first().text().trim().toLowerCase();
  if (h1Text.includes(kw)) {
    checks.push({ name: 'Keyword in H1', status: 'pass', message: `Keyword found in H1 heading.`, category: CAT, weight: 8, score: 8 });
  } else if (h1Text) {
    checks.push({ name: 'Keyword in H1', status: 'warning', message: `Keyword "${keyword}" not found in the H1 heading.`, tip: 'Include your primary keyword in the H1. The H1 strongly signals to search engines what the page is about.', category: CAT, weight: 8, score: 0 });
  }

  // ── Keyword in H2s ──
  let kwInH2 = 0;
  const h2Count = $('h2').length;
  $('h2').each((_, el) => {
    if ($(el).text().toLowerCase().includes(kw)) kwInH2++;
  });
  if (h2Count > 0 && kwInH2 > 0) {
    checks.push({ name: 'Keyword in Subheadings', status: 'pass', message: `Keyword found in ${kwInH2} of ${h2Count} H2 subheading(s).`, category: CAT, weight: 4, score: 4 });
  } else if (h2Count > 0) {
    checks.push({ name: 'Keyword in Subheadings', status: 'warning', message: `Keyword not found in any H2 subheadings.`, tip: 'Use your keyword or close variations in at least one H2 heading to reinforce topic relevance.', category: CAT, weight: 4, score: 0 });
  }

  // ── Keyword in URL ──
  const urlPath = new URL(pageData.url).pathname.toLowerCase();
  const kwSlug = kw.replace(/\s+/g, '-');
  const kwParts = kw.split(/\s+/);
  const kwInUrl = urlPath.includes(kwSlug) || kwParts.every(part => urlPath.includes(part));
  if (kwInUrl) {
    checks.push({ name: 'Keyword in URL', status: 'pass', message: `Keyword reflected in the URL path.`, category: CAT, weight: 5, score: 5 });
  } else {
    checks.push({ name: 'Keyword in URL', status: 'warning', message: `Keyword "${keyword}" not found in URL path.`, tip: 'Include your keyword in the URL slug (e.g., /best-running-shoes). URLs with keywords rank slightly better, especially on Bing.', category: CAT, weight: 5, score: 0 });
  }

  // ── Keyword in first 100 words ──
  const bodyClone = $('body').clone();
  bodyClone.find('script, style, noscript, svg').remove();
  const bodyText = bodyClone.text().replace(/\s+/g, ' ').trim().toLowerCase();
  const first100Words = bodyText.split(/\s+/).slice(0, 100).join(' ');
  if (first100Words.includes(kw)) {
    checks.push({ name: 'Keyword in First 100 Words', status: 'pass', message: `Keyword appears early in the content.`, category: CAT, weight: 5, score: 5 });
  } else {
    checks.push({ name: 'Keyword in First 100 Words', status: 'warning', message: `Keyword not found in the first 100 words.`, tip: 'Introduce your primary keyword within the first 100 words (first paragraph). This signals topic relevance to Google and helps AI extraction.', category: CAT, weight: 5, score: 0 });
  }

  // ── Keyword density ──
  const words = bodyText.split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;
  if (wordCount > 50) {
    // Count keyword occurrences (can be multi-word)
    const kwRegex = new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    const matches = bodyText.match(kwRegex);
    const kwCount = matches ? matches.length : 0;
    // For multi-word keywords, density = (occurrences * keyword word count) / total words * 100
    const kwWordCount = kw.split(/\s+/).length;
    const density = ((kwCount * kwWordCount) / wordCount) * 100;

    if (density === 0) {
      checks.push({ name: 'Keyword Density', status: 'fail', message: `Keyword "${keyword}" not found in body content.`, tip: 'Your target keyword does not appear in the page content at all. Add it naturally throughout the text.', category: CAT, weight: 6, score: 0 });
    } else if (density < 0.5) {
      checks.push({ name: 'Keyword Density', status: 'warning', message: `Low keyword density (${density.toFixed(2)}%, ${kwCount} occurrences). Aim for 1-2%.`, tip: 'Increase keyword usage slightly. A density of 1-2% is ideal. Use the keyword and natural variations throughout the content.', category: CAT, weight: 6, score: 3 });
    } else if (density > 3) {
      checks.push({ name: 'Keyword Density', status: 'warning', message: `High keyword density (${density.toFixed(2)}%, ${kwCount} occurrences). May look like stuffing.`, tip: 'Reduce keyword usage. Over 3% density can trigger keyword stuffing penalties. Use synonyms and natural language instead.', category: CAT, weight: 6, score: 3 });
    } else {
      checks.push({ name: 'Keyword Density', status: 'pass', message: `Good keyword density (${density.toFixed(2)}%, ${kwCount} occurrences in ${wordCount} words).`, category: CAT, weight: 6, score: 6 });
    }
  }

  // ── Keyword in alt text ──
  let kwInAlt = 0;
  const imgCount = $('img').length;
  $('img').each((_, el) => {
    const alt = ($(el).attr('alt') || '').toLowerCase();
    if (alt.includes(kw)) kwInAlt++;
  });
  if (imgCount > 0) {
    if (kwInAlt > 0) {
      checks.push({ name: 'Keyword in Image Alt', status: 'pass', message: `Keyword found in ${kwInAlt} image alt attribute(s).`, category: CAT, weight: 3, score: 3 });
    } else {
      checks.push({ name: 'Keyword in Image Alt', status: 'warning', message: `Keyword not found in any image alt text.`, tip: 'Include your keyword in at least one relevant image alt attribute. This helps with image search rankings and overall topical relevance.', category: CAT, weight: 3, score: 0 });
    }
  }

  return checks;
}
