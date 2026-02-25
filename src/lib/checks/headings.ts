import type { CheerioAPI } from 'cheerio';
import type { CheckResult } from '../types';

const CAT = 'Headings & Structure';

export function analyzeHeadings($: CheerioAPI): CheckResult[] {
  const checks: CheckResult[] = [];

  // ── H1 tag ──
  const h1s = $('h1');
  if (h1s.length === 0) {
    checks.push({ name: 'H1 Tag', status: 'fail', message: 'No H1 heading found.', tip: 'Add exactly one H1 tag containing your primary keyword. The H1 is the most important heading for Google, Bing, and AI search engines.', category: CAT, weight: 9, score: 0 });
  } else if (h1s.length > 1) {
    checks.push({ name: 'H1 Tag', status: 'warning', message: `Multiple H1 tags found (${h1s.length}). Best practice is one H1 per page.`, tip: 'Use a single H1 for your main topic. Bing may even swap your meta description with the H1 in search results.', category: CAT, weight: 9, score: 5 });
  } else {
    const h1Text = h1s.first().text().trim();
    if (h1Text.length < 10) {
      checks.push({ name: 'H1 Tag', status: 'warning', message: `H1 is very short: "${h1Text}"`, tip: 'Make your H1 more descriptive and include your target keyword.', category: CAT, weight: 9, score: 6 });
    } else {
      checks.push({ name: 'H1 Tag', status: 'pass', message: `H1 present: "${h1Text.substring(0, 80)}${h1Text.length > 80 ? '...' : ''}"`, category: CAT, weight: 9, score: 9 });
    }
  }

  // ── H2 subheadings ──
  const h2s = $('h2');
  if (h2s.length === 0) {
    checks.push({ name: 'H2 Subheadings', status: 'warning', message: 'No H2 subheadings found.', tip: 'Use H2 tags to break content into sections. AI search engines rely on clear heading structure to extract and cite your content.', category: CAT, weight: 5, score: 0 });
  } else {
    checks.push({ name: 'H2 Subheadings', status: 'pass', message: `${h2s.length} H2 subheading(s) found.`, category: CAT, weight: 5, score: 5 });
  }

  // ── Heading hierarchy ──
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

  if (headingLevels.length === 0) {
    checks.push({ name: 'Heading Hierarchy', status: 'fail', message: 'No headings found on the page.', tip: 'Add a proper heading structure (H1 → H2 → H3). Headings are crucial for SEO, accessibility, and AI content extraction.', category: CAT, weight: 5, score: 0 });
  } else if (hasSkippedLevel) {
    checks.push({ name: 'Heading Hierarchy', status: 'warning', message: 'Heading levels are skipped (e.g., H1 → H3).', tip: 'Follow a logical heading order: H1 → H2 → H3. Don\'t skip levels. This improves accessibility and helps search engines understand content structure.', category: CAT, weight: 5, score: 2 });
  } else {
    checks.push({ name: 'Heading Hierarchy', status: 'pass', message: 'Heading hierarchy is properly structured.', category: CAT, weight: 5, score: 5 });
  }

  // ── Semantic HTML elements ──
  const hasMain = $('main').length > 0;
  const hasNav = $('nav').length > 0;
  const hasArticle = $('article').length > 0;
  const hasHeader = $('header').length > 0;
  const hasFooter = $('footer').length > 0;
  const semanticCount = [hasMain, hasNav, hasArticle, hasHeader, hasFooter].filter(Boolean).length;

  if (semanticCount === 0) {
    checks.push({ name: 'Semantic HTML', status: 'warning', message: 'No semantic HTML5 elements found (main, nav, article, header, footer).', tip: 'Use semantic elements like <main>, <article>, <nav>, <header>, <footer>. They help search engines and screen readers understand your page layout.', category: CAT, weight: 4, score: 0 });
  } else if (semanticCount <= 2) {
    checks.push({ name: 'Semantic HTML', status: 'warning', message: `Only ${semanticCount} semantic element(s) found. Consider adding more.`, tip: 'Add <main> for primary content, <nav> for navigation, <article> for standalone content. AI systems use these to identify key content areas.', category: CAT, weight: 4, score: 2 });
  } else {
    checks.push({ name: 'Semantic HTML', status: 'pass', message: `${semanticCount} semantic HTML5 elements found.`, category: CAT, weight: 4, score: 4 });
  }

  // ── Heading count ratio ──
  const totalHeadings = headingLevels.length;
  const bodyClone = $('body').clone();
  bodyClone.find('script, style, noscript').remove();
  const wordCount = bodyClone.text().replace(/\s+/g, ' ').trim().split(/\s+/).filter(w => w.length > 0).length;

  if (wordCount > 500 && totalHeadings < 3) {
    checks.push({ name: 'Heading Density', status: 'warning', message: `Only ${totalHeadings} heading(s) for ${wordCount} words of content.`, tip: 'Add more subheadings to break up long content. Aim for a heading roughly every 200-300 words for better readability and SEO.', category: CAT, weight: 3, score: 1 });
  } else if (totalHeadings > 0) {
    checks.push({ name: 'Heading Density', status: 'pass', message: `Good heading distribution: ${totalHeadings} heading(s) for ${wordCount} words.`, category: CAT, weight: 3, score: 3 });
  }

  return checks;
}
