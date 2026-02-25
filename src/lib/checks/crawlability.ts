import type { CheerioAPI } from 'cheerio';
import type { CheckResult, PageData } from '../types';

const CAT = 'Crawlability & Indexing';

export function analyzeCrawlability($: CheerioAPI, pageData: PageData): CheckResult[] {
  const checks: CheckResult[] = [];

  // ── robots.txt existence ──
  if (pageData.robotsTxt) {
    checks.push({ name: 'robots.txt', status: 'pass', message: 'robots.txt file found.', category: CAT, weight: 5, score: 5 });

    // Check for sitemap reference in robots.txt
    const hasSitemapRef = /sitemap:/i.test(pageData.robotsTxt);
    if (hasSitemapRef) {
      checks.push({ name: 'Sitemap in robots.txt', status: 'pass', message: 'Sitemap URL referenced in robots.txt.', category: CAT, weight: 3, score: 3 });
    } else {
      checks.push({ name: 'Sitemap in robots.txt', status: 'warning', message: 'No Sitemap directive found in robots.txt.', tip: 'Add "Sitemap: https://yoursite.com/sitemap.xml" to robots.txt. This helps all search engines discover your sitemap automatically.', category: CAT, weight: 3, score: 0 });
    }

    // Check if page is blocked by robots.txt
    const disallowAll = /disallow:\s*\/\s*$/im.test(pageData.robotsTxt);
    if (disallowAll) {
      checks.push({ name: 'robots.txt Blocking', status: 'fail', message: 'robots.txt contains "Disallow: /" — blocking all crawlers!', tip: 'Your robots.txt is blocking the entire site from being crawled. Remove or modify the Disallow: / directive unless this is intentional.', category: CAT, weight: 8, score: 0 });
    }

    // Check AI crawler policies
    const aiCrawlers = [
      { name: 'GPTBot', label: 'OpenAI/ChatGPT' },
      { name: 'ClaudeBot', label: 'Anthropic/Claude' },
      { name: 'PerplexityBot', label: 'Perplexity' },
      { name: 'Google-Extended', label: 'Google AI training' },
    ];

    const blockedAi: string[] = [];
    const allowedAi: string[] = [];

    for (const crawler of aiCrawlers) {
      const crawlerSection = new RegExp(`user-agent:\\s*${crawler.name}[\\s\\S]*?(?=user-agent:|$)`, 'i');
      const match = pageData.robotsTxt.match(crawlerSection);
      if (match && /disallow:\s*\/\s*$/im.test(match[0])) {
        blockedAi.push(crawler.label);
      } else {
        allowedAi.push(crawler.label);
      }
    }

    // Check search-specific AI bots
    const searchBots = ['OAI-SearchBot', 'Claude-SearchBot'];
    const blockedSearchBots: string[] = [];
    for (const bot of searchBots) {
      const section = new RegExp(`user-agent:\\s*${bot}[\\s\\S]*?(?=user-agent:|$)`, 'i');
      const match = pageData.robotsTxt.match(section);
      if (match && /disallow:\s*\/\s*$/im.test(match[0])) {
        blockedSearchBots.push(bot);
      }
    }

    if (blockedAi.length > 0) {
      checks.push({ name: 'AI Crawler Access', status: 'warning', message: `Blocked AI crawlers: ${blockedAi.join(', ')}.`, tip: `Blocking AI crawlers makes you invisible in their search results. Consider allowing search bots (OAI-SearchBot, Claude-SearchBot) while blocking training bots.${blockedSearchBots.length > 0 ? ' WARNING: You are also blocking AI search bots!' : ''}`, category: CAT, weight: 5, score: blockedSearchBots.length > 0 ? 1 : 3 });
    } else {
      checks.push({ name: 'AI Crawler Access', status: 'pass', message: 'No AI crawlers blocked in robots.txt.', category: CAT, weight: 5, score: 5 });
    }
  } else {
    checks.push({ name: 'robots.txt', status: 'warning', message: 'No robots.txt file found.', tip: 'Create a robots.txt file at your site root. It tells search engines and AI crawlers which pages to crawl and references your sitemap.', category: CAT, weight: 5, score: 0 });
  }

  // ── sitemap.xml ──
  if (pageData.sitemapExists) {
    checks.push({ name: 'XML Sitemap', status: 'pass', message: 'XML sitemap found at /sitemap.xml.', category: CAT, weight: 5, score: 5 });
  } else {
    checks.push({ name: 'XML Sitemap', status: 'warning', message: 'No XML sitemap found at /sitemap.xml.', tip: 'Create an XML sitemap and submit it to Google Search Console and Bing Webmaster Tools. It helps search engines discover and index all your pages.', category: CAT, weight: 5, score: 0 });
  }

  // Also check for sitemap link in HTML
  const sitemapLink = $('a[href*="sitemap"], link[rel="sitemap"]');
  if (sitemapLink.length > 0) {
    checks.push({ name: 'HTML Sitemap Link', status: 'pass', message: 'Sitemap link found in HTML.', category: CAT, weight: 2, score: 2 });
  }

  // ── llms.txt (AI readiness) ──
  if (pageData.llmsTxt) {
    const hasTitle = pageData.llmsTxt.trim().startsWith('#');
    const hasLinks = /\[.*\]\(.*\)/.test(pageData.llmsTxt);
    if (hasTitle && hasLinks) {
      checks.push({ name: 'llms.txt', status: 'pass', message: 'Well-formatted llms.txt found — helps AI systems understand your site.', category: CAT, weight: 4, score: 4 });
    } else {
      checks.push({ name: 'llms.txt', status: 'warning', message: 'llms.txt found but may not follow the specification format.', tip: 'Format llms.txt with a # Title, > summary blockquote, and ## sections with [link](url): description entries. See llmstxt.org.', category: CAT, weight: 4, score: 2 });
    }
  } else {
    checks.push({ name: 'llms.txt', status: 'warning', message: 'No llms.txt file found.', tip: 'Create /llms.txt to help AI systems understand your site structure. It is a proposed standard (like robots.txt for LLMs). Anthropic, Yoast, and others already support it.', category: CAT, weight: 4, score: 0 });
  }

  // ── Pagination ──
  const hasRelNext = $('link[rel="next"]').length > 0;
  const hasRelPrev = $('link[rel="prev"]').length > 0;
  if (hasRelNext || hasRelPrev) {
    checks.push({ name: 'Pagination Links', status: 'pass', message: `Pagination rel links found (${hasRelNext ? 'next' : ''}${hasRelNext && hasRelPrev ? '/' : ''}${hasRelPrev ? 'prev' : ''}).`, category: CAT, weight: 2, score: 2 });
  }

  // ── RSS/Atom feed ──
  const rssFeed = $('link[type="application/rss+xml"], link[type="application/atom+xml"]');
  if (rssFeed.length > 0) {
    checks.push({ name: 'RSS/Atom Feed', status: 'pass', message: `${rssFeed.length} RSS/Atom feed(s) discovered.`, category: CAT, weight: 2, score: 2 });
  } else {
    checks.push({ name: 'RSS/Atom Feed', status: 'warning', message: 'No RSS or Atom feed link found.', tip: 'Add <link rel="alternate" type="application/rss+xml" href="/feed.xml"> for content syndication. Feeds help search engines discover new content faster.', category: CAT, weight: 2, score: 0 });
  }

  return checks;
}
