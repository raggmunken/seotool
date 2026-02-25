import type { CheerioAPI } from 'cheerio';
import type { CheckResult } from '../types';

const CAT = 'Content Quality';

export function analyzeContent($: CheerioAPI): CheckResult[] {
  const checks: CheckResult[] = [];

  // Extract body text
  const bodyClone = $('body').clone();
  bodyClone.find('script, style, noscript, svg').remove();
  const bodyText = bodyClone.text().replace(/\s+/g, ' ').trim();
  const words = bodyText.split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;
  const htmlLength = $.html().length;

  // ── Word count ──
  if (wordCount < 100) {
    checks.push({ name: 'Content Length', status: 'fail', message: `Very thin content (${wordCount} words).`, tip: 'Pages with less than 300 words are considered thin content by Google. AI search engines need substantial content to extract and cite. Aim for 600+ words.', category: CAT, weight: 8, score: 1 });
  } else if (wordCount < 300) {
    checks.push({ name: 'Content Length', status: 'warning', message: `Short content (${wordCount} words).`, tip: 'Expand to at least 600 words. Comprehensive content ranks better on Google and is 40% more likely to be cited by AI search.', category: CAT, weight: 8, score: 3 });
  } else if (wordCount < 600) {
    checks.push({ name: 'Content Length', status: 'warning', message: `${wordCount} words — consider adding more depth.`, tip: 'For competitive topics, aim for 1000+ words. Cover subtopics thoroughly. Bing particularly favors longer, comprehensive content.', category: CAT, weight: 8, score: 5 });
  } else {
    checks.push({ name: 'Content Length', status: 'pass', message: `Good content length (${wordCount} words).`, category: CAT, weight: 8, score: 8 });
  }

  // ── Content-to-HTML ratio ──
  const textLength = bodyText.length;
  const ratio = htmlLength > 0 ? (textLength / htmlLength) * 100 : 0;
  if (ratio < 10) {
    checks.push({ name: 'Content-to-HTML Ratio', status: 'warning', message: `Low text-to-HTML ratio (${ratio.toFixed(1)}%). Page is mostly code.`, tip: 'Aim for at least 20% content-to-HTML ratio. Remove unnecessary markup, inline styles, and scripts to improve the ratio.', category: CAT, weight: 4, score: 1 });
  } else if (ratio < 20) {
    checks.push({ name: 'Content-to-HTML Ratio', status: 'warning', message: `Content-to-HTML ratio is ${ratio.toFixed(1)}%. Could be better.`, tip: 'A healthy ratio is 25-70%. Consider adding more textual content or reducing HTML bloat.', category: CAT, weight: 4, score: 2 });
  } else {
    checks.push({ name: 'Content-to-HTML Ratio', status: 'pass', message: `Good content-to-HTML ratio (${ratio.toFixed(1)}%).`, category: CAT, weight: 4, score: 4 });
  }

  // ── Paragraphs ──
  const paragraphs = $('p').filter((_, el) => $(el).text().trim().length > 20);
  if (paragraphs.length === 0) {
    checks.push({ name: 'Paragraph Structure', status: 'warning', message: 'No proper paragraph content found.', tip: 'Structure content with <p> tags. Well-structured content is easier for search engines and AI to parse and extract.', category: CAT, weight: 4, score: 0 });
  } else {
    checks.push({ name: 'Paragraph Structure', status: 'pass', message: `${paragraphs.length} content paragraph(s) found.`, category: CAT, weight: 4, score: 4 });
  }

  // ── Readability: average sentence length ──
  const sentences = bodyText.split(/[.!?]+/).filter(s => s.trim().length > 10);
  if (sentences.length > 3) {
    const avgSentenceWords = words.length / sentences.length;
    if (avgSentenceWords > 30) {
      checks.push({ name: 'Readability', status: 'warning', message: `Average sentence length is ${Math.round(avgSentenceWords)} words — too complex.`, tip: 'Shorten your sentences. Aim for 15-20 words per sentence. AI search engines prefer clear, simple language with subject-verb-object structure.', category: CAT, weight: 4, score: 1 });
    } else if (avgSentenceWords > 22) {
      checks.push({ name: 'Readability', status: 'warning', message: `Average sentence length is ${Math.round(avgSentenceWords)} words — slightly long.`, tip: 'Try to keep average sentence length under 20 words for better readability and AI comprehension.', category: CAT, weight: 4, score: 2 });
    } else {
      checks.push({ name: 'Readability', status: 'pass', message: `Good readability (avg ${Math.round(avgSentenceWords)} words/sentence).`, category: CAT, weight: 4, score: 4 });
    }
  }

  // ── Lists (featured snippets) ──
  const lists = $('ul, ol');
  if (lists.length > 0) {
    checks.push({ name: 'Lists', status: 'pass', message: `${lists.length} list(s) found — good for featured snippets.`, category: CAT, weight: 3, score: 3 });
  } else if (wordCount > 200) {
    checks.push({ name: 'Lists', status: 'warning', message: 'No lists found on the page.', tip: 'Add lists where appropriate. 78% of AI-generated answers include list formats. Lists also help win featured snippet positions.', category: CAT, weight: 3, score: 0 });
  }

  // ── Tables ──
  const tables = $('table');
  if (tables.length > 0) {
    const hasHeaders = $('table th').length > 0;
    if (hasHeaders) {
      checks.push({ name: 'Data Tables', status: 'pass', message: `${tables.length} data table(s) with proper headers found.`, category: CAT, weight: 2, score: 2 });
    } else {
      checks.push({ name: 'Data Tables', status: 'warning', message: 'Tables found but missing <th> headers.', tip: 'Add <th> elements to table headers for accessibility and to help search engines understand tabular data.', category: CAT, weight: 2, score: 1 });
    }
  }

  // ── Text emphasis ──
  const strongText = $('strong, b');
  if (strongText.length > 0 && wordCount > 100) {
    checks.push({ name: 'Text Emphasis', status: 'pass', message: 'Bold/strong text used for emphasis.', category: CAT, weight: 2, score: 2 });
  } else if (wordCount > 200) {
    checks.push({ name: 'Text Emphasis', status: 'warning', message: 'No bold/strong text found.', tip: 'Use <strong> to emphasize important keywords and phrases. It provides a minor SEO signal.', category: CAT, weight: 2, score: 0 });
  }

  // ── Content freshness signals ──
  const timeElements = $('time[datetime]');
  const hasDatePublished = $('[itemprop="datePublished"], [property="article:published_time"]').length > 0;
  const hasDateModified = $('[itemprop="dateModified"], [property="article:modified_time"]').length > 0;

  if (hasDatePublished || timeElements.length > 0) {
    const freshnessDetails = [];
    if (hasDatePublished) freshnessDetails.push('published date');
    if (hasDateModified) freshnessDetails.push('modified date');
    if (timeElements.length > 0) freshnessDetails.push('<time> elements');
    checks.push({ name: 'Content Freshness Signals', status: 'pass', message: `Freshness signals found: ${freshnessDetails.join(', ')}.`, category: CAT, weight: 3, score: 3 });
  } else if (wordCount > 200) {
    checks.push({ name: 'Content Freshness Signals', status: 'warning', message: 'No visible publication or modification dates found.', tip: 'Add visible dates and use <time datetime="..."> elements. Google and AI search engines use freshness as a ranking signal. Use datePublished/dateModified in schema too.', category: CAT, weight: 3, score: 0 });
  }

  // ── FAQ content detection ──
  const faqSignals = $('*:contains("FAQ"), *:contains("Frequently Asked"), details, summary, [itemtype*="FAQPage"]');
  const hasQuestionHeadings = $('h2, h3').filter((_, el) => /\?$/.test($(el).text().trim())).length;
  if (hasQuestionHeadings >= 2) {
    checks.push({ name: 'Q&A Content', status: 'pass', message: `${hasQuestionHeadings} question-style headings found — good for AI citation.`, category: CAT, weight: 3, score: 3 });
  } else if (wordCount > 500) {
    checks.push({ name: 'Q&A Content', status: 'warning', message: 'No Q&A or FAQ content detected.', tip: 'Add FAQ sections with question headings. Pages with Q&A structures are 40% more likely to be cited by AI search engines.', category: CAT, weight: 3, score: 0 });
  }

  return checks;
}
