import type { CheerioAPI } from 'cheerio';
import type { CheckResult, PageData } from '../types';

const CAT = 'Links';

export function analyzeLinks($: CheerioAPI, pageData: PageData): CheckResult[] {
  const checks: CheckResult[] = [];

  const links = $('a[href]');
  const totalLinks = links.length;

  if (totalLinks === 0) {
    checks.push({ name: 'Links Present', status: 'fail', message: 'No links found on the page.', tip: 'Add internal links to other pages on your site and external links to authoritative sources. Both Google and Bing use link signals.', category: CAT, weight: 5, score: 0 });
    return checks;
  }

  let internalLinks = 0;
  let externalLinks = 0;
  let emptyAnchors = 0;
  let nofollowCount = 0;
  let javascriptLinks = 0;
  let hashOnlyLinks = 0;
  let externalWithoutNoopener = 0;
  let genericAnchors = 0;

  const pageHost = new URL(pageData.url).hostname;

  links.each((_, el) => {
    const href = $(el).attr('href') || '';
    const text = $(el).text().trim();
    const rel = $(el).attr('rel') || '';
    const target = $(el).attr('target') || '';

    if (text === '' && !$(el).find('img').length && !$(el).attr('aria-label')) emptyAnchors++;
    if (rel.includes('nofollow')) nofollowCount++;
    if (/^(click here|read more|here|learn more|link|this)$/i.test(text)) genericAnchors++;

    if (href.startsWith('javascript:')) {
      javascriptLinks++;
      return;
    }
    if (href === '#' || href === '') {
      hashOnlyLinks++;
      return;
    }
    if (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) {
      return;
    }

    try {
      const linkUrl = new URL(href, pageData.url);
      if (linkUrl.hostname === pageHost) {
        internalLinks++;
      } else {
        externalLinks++;
        if (target === '_blank' && !rel.includes('noopener')) {
          externalWithoutNoopener++;
        }
      }
    } catch {
      internalLinks++;
    }
  });

  // ── Internal links ──
  if (internalLinks === 0) {
    checks.push({ name: 'Internal Links', status: 'warning', message: 'No internal links found.', tip: 'Add internal links to help search engines discover your site structure. Every important page should be reachable within 3 clicks from the homepage.', category: CAT, weight: 6, score: 0 });
  } else if (internalLinks < 3) {
    checks.push({ name: 'Internal Links', status: 'warning', message: `Only ${internalLinks} internal link(s). Consider adding more.`, tip: 'Add contextual internal links within your body content. This builds topical authority and helps distribute link equity.', category: CAT, weight: 6, score: 3 });
  } else {
    checks.push({ name: 'Internal Links', status: 'pass', message: `${internalLinks} internal link(s) found.`, category: CAT, weight: 6, score: 6 });
  }

  // ── External links ──
  if (externalLinks === 0) {
    checks.push({ name: 'External Links', status: 'warning', message: 'No external links found.', tip: 'Link to reputable external sources. It signals well-researched content to Google and increases your credibility for AI citation.', category: CAT, weight: 4, score: 1 });
  } else {
    checks.push({ name: 'External Links', status: 'pass', message: `${externalLinks} external link(s) found.`, category: CAT, weight: 4, score: 4 });
  }

  // ── Anchor text quality ──
  if (emptyAnchors > 0) {
    checks.push({ name: 'Empty Anchor Text', status: 'warning', message: `${emptyAnchors} link(s) with no text or aria-label.`, tip: 'Add descriptive anchor text or aria-label to all links. Screen readers and search engines need text to understand what the link points to.', category: CAT, weight: 4, score: 1 });
  } else {
    checks.push({ name: 'Empty Anchor Text', status: 'pass', message: 'All links have text or aria-label.', category: CAT, weight: 4, score: 4 });
  }

  if (genericAnchors > 0) {
    checks.push({ name: 'Generic Anchor Text', status: 'warning', message: `${genericAnchors} link(s) use generic text like "click here" or "read more".`, tip: 'Replace generic anchor text with descriptive keywords. "View our pricing plans" is far better than "click here" for SEO.', category: CAT, weight: 3, score: 1 });
  } else {
    checks.push({ name: 'Generic Anchor Text', status: 'pass', message: 'No generic anchor text found. Good keyword usage in links.', category: CAT, weight: 3, score: 3 });
  }

  // ── JavaScript/broken links ──
  if (javascriptLinks > 0) {
    checks.push({ name: 'JavaScript Links', status: 'warning', message: `${javascriptLinks} link(s) use javascript: URLs.`, tip: 'Replace javascript: links with proper <a href> or <button> elements. Search engines cannot follow javascript: links.', category: CAT, weight: 3, score: 0 });
  }

  // ── External links security ──
  if (externalWithoutNoopener > 0) {
    checks.push({ name: 'External Link Security', status: 'warning', message: `${externalWithoutNoopener} external link(s) with target="_blank" missing rel="noopener".`, tip: 'Add rel="noopener noreferrer" to external links with target="_blank" to prevent tabnabbing security vulnerability.', category: CAT, weight: 3, score: 1 });
  } else if (externalLinks > 0) {
    checks.push({ name: 'External Link Security', status: 'pass', message: 'External links properly use rel="noopener".', category: CAT, weight: 3, score: 3 });
  }

  // ── Excessive links check ──
  if (totalLinks > 200) {
    checks.push({ name: 'Link Count', status: 'warning', message: `${totalLinks} total links on the page. This is excessive.`, tip: 'Too many links dilute PageRank and can look spammy. Keep links focused and relevant. Google recommends a "reasonable number."', category: CAT, weight: 3, score: 1 });
  } else {
    checks.push({ name: 'Link Count', status: 'pass', message: `${totalLinks} total links — reasonable count.`, category: CAT, weight: 3, score: 3 });
  }

  // ── Nofollow ratio ──
  if (totalLinks > 5) {
    const nofollowRatio = (nofollowCount / totalLinks) * 100;
    if (nofollowRatio > 50) {
      checks.push({ name: 'Nofollow Ratio', status: 'warning', message: `${nofollowRatio.toFixed(0)}% of links are nofollow (${nofollowCount}/${totalLinks}).`, tip: 'An excessive nofollow ratio can limit link equity flow. Only use rel="nofollow" for untrusted or sponsored links, not for all outbound links.', category: CAT, weight: 3, score: 1 });
    } else if (nofollowCount > 0) {
      checks.push({ name: 'Nofollow Ratio', status: 'pass', message: `${nofollowCount} nofollow link(s) of ${totalLinks} total (${nofollowRatio.toFixed(0)}%).`, category: CAT, weight: 3, score: 3 });
    } else {
      checks.push({ name: 'Nofollow Ratio', status: 'pass', message: 'No nofollow links — all link equity flows naturally.', category: CAT, weight: 3, score: 3 });
    }
  }

  return checks;
}
