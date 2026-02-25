import type { CheerioAPI } from 'cheerio';
import type { CheckResult, PageData } from '../types';

const CAT = 'AI & Search Readiness';

export function analyzeAiReadiness($: CheerioAPI, pageData: PageData): CheckResult[] {
  const checks: CheckResult[] = [];

  const bodyClone = $('body').clone();
  bodyClone.find('script, style, noscript, svg').remove();
  const bodyText = bodyClone.text().replace(/\s+/g, ' ').trim();
  const wordCount = bodyText.split(/\s+/).filter(w => w.length > 0).length;

  // ── Content structure for AI extraction ──
  const h2Count = $('h2').length;
  const h3Count = $('h3').length;
  const paragraphs = $('p').filter((_, el) => $(el).text().trim().length > 30).length;
  const lists = $('ul, ol').length;

  if (h2Count >= 2 && paragraphs >= 3 && wordCount > 300) {
    checks.push({ name: 'Content Structure for AI', status: 'pass', message: 'Well-structured content: headings, paragraphs, and sufficient depth for AI extraction.', category: CAT, weight: 7, score: 7 });
  } else if (h2Count >= 1 && paragraphs >= 2) {
    checks.push({ name: 'Content Structure for AI', status: 'warning', message: 'Content structure is basic. AI engines prefer more detailed structure.', tip: 'AI systems extract content from well-structured pages. Use multiple H2/H3 sections, each with 134-167 word passages. Start each section with a direct answer.', category: CAT, weight: 7, score: 4 });
  } else {
    checks.push({ name: 'Content Structure for AI', status: 'fail', message: 'Poor content structure for AI extraction.', tip: 'AI search engines (Google AI Overviews, ChatGPT, Perplexity) need clear heading structure and substantive paragraphs to cite your content. Restructure with H2 sections and detailed passages.', category: CAT, weight: 7, score: 1 });
  }

  // ── Direct answer format (BLUF) ──
  const firstParagraph = $('article p, main p, .content p, p').first().text().trim();
  if (firstParagraph.length >= 40 && firstParagraph.length <= 300) {
    checks.push({ name: 'Direct Answer (BLUF)', status: 'pass', message: 'First paragraph provides a concise answer (good for AI citation).', category: CAT, weight: 5, score: 5 });
  } else if (firstParagraph.length > 0) {
    checks.push({ name: 'Direct Answer (BLUF)', status: 'warning', message: firstParagraph.length < 40 ? 'First paragraph is too brief for AI extraction.' : 'First paragraph is very long. AI prefers concise lead-in answers.', tip: 'Lead with a direct answer in the first 40-60 words (Bottom Line Up Front). 44% of ChatGPT citations come from the first third of page content.', category: CAT, weight: 5, score: 2 });
  }

  // ── Q&A and FAQ content ──
  const questionHeadings = $('h2, h3').filter((_, el) => /\?$/.test($(el).text().trim())).length;
  if (questionHeadings >= 3) {
    checks.push({ name: 'Q&A Format', status: 'pass', message: `${questionHeadings} Q&A sections found — highly favored by AI search.`, category: CAT, weight: 5, score: 5 });
  } else if (questionHeadings >= 1) {
    checks.push({ name: 'Q&A Format', status: 'warning', message: `Only ${questionHeadings} Q&A heading(s). Add more for better AI visibility.`, tip: 'Pages with Q&A structures are 40% more likely to be cited by AI. Use natural question headings like "How long does X take?"', category: CAT, weight: 5, score: 2 });
  } else if (wordCount > 300) {
    checks.push({ name: 'Q&A Format', status: 'warning', message: 'No question-style headings found.', tip: 'Add FAQ or Q&A sections with question headings (ending in ?). AI search engines heavily favor this format for citation.', category: CAT, weight: 5, score: 0 });
  }

  // ── Cited sources / outbound references ──
  const externalLinks = $('a[href^="http"]').filter((_, el) => {
    try {
      return new URL($(el).attr('href') || '', pageData.url).hostname !== new URL(pageData.url).hostname;
    } catch { return false; }
  }).length;

  if (externalLinks >= 3) {
    checks.push({ name: 'Source Citations', status: 'pass', message: `${externalLinks} external references found — signals well-researched content.`, category: CAT, weight: 4, score: 4 });
  } else if (externalLinks >= 1) {
    checks.push({ name: 'Source Citations', status: 'warning', message: `Only ${externalLinks} external reference(s). AI values cited sources.`, tip: 'Adding trusted citations generated 132% improved AI visibility in research. Link to authoritative sources to signal credibility.', category: CAT, weight: 4, score: 2 });
  } else if (wordCount > 300) {
    checks.push({ name: 'Source Citations', status: 'warning', message: 'No external source citations found.', tip: 'Content with verifiable facts and citations has r=0.89 correlation with AI citation. Link to authoritative references.', category: CAT, weight: 4, score: 0 });
  }

  // ── Author/E-E-A-T signals ──
  const hasAuthorByline = $('[rel="author"], .author, [itemprop="author"], .byline, [class*="author"]').length > 0;
  const hasAboutPage = $('a[href*="/about"]').length > 0;
  const hasAuthorSchema = $('script[type="application/ld+json"]').text().includes('"author"');

  const eatSignals = [hasAuthorByline, hasAboutPage, hasAuthorSchema].filter(Boolean).length;
  if (eatSignals >= 2) {
    checks.push({ name: 'E-E-A-T Signals', status: 'pass', message: 'Good authorship and trust signals found (author byline, about page, schema).', category: CAT, weight: 5, score: 5 });
  } else if (eatSignals === 1) {
    checks.push({ name: 'E-E-A-T Signals', status: 'warning', message: 'Limited E-E-A-T signals detected.', tip: 'Add author bylines with credentials, link to an About page, and include Person schema for authors. AI systems evaluate Experience, Expertise, Authoritativeness, and Trustworthiness.', category: CAT, weight: 5, score: 2 });
  } else {
    checks.push({ name: 'E-E-A-T Signals', status: 'warning', message: 'No author or trust signals found.', tip: 'Add visible author information, an About page, and author schema. Brand search volume is the strongest predictor of AI citations (r=0.334).', category: CAT, weight: 5, score: 0 });
  }

  // ── Structured data for AI ──
  const jsonLd = $('script[type="application/ld+json"]').length;
  if (jsonLd > 0) {
    checks.push({ name: 'Structured Data for AI', status: 'pass', message: `${jsonLd} JSON-LD block(s) — helps AI understand your content.`, category: CAT, weight: 4, score: 4 });
  } else {
    checks.push({ name: 'Structured Data for AI', status: 'warning', message: 'No JSON-LD structured data for AI parsing.', tip: 'Pages with proper schema markup are quoted 1.7x more by ChatGPT and have 2.5x higher chance of appearing in AI answers. Add JSON-LD.', category: CAT, weight: 4, score: 0 });
  }

  // ── Multi-modal content ──
  const hasImages = $('img').length > 0;
  const hasVideo = $('video, iframe[src*="youtube"], iframe[src*="vimeo"]').length > 0;
  const hasTables = $('table').length > 0;

  const modalCount = [hasImages, hasVideo, hasTables, lists > 0].filter(Boolean).length;
  if (modalCount >= 3) {
    checks.push({ name: 'Multi-Modal Content', status: 'pass', message: 'Rich multi-modal content: text, images, lists, tables/video.', category: CAT, weight: 4, score: 4 });
  } else if (modalCount >= 1) {
    checks.push({ name: 'Multi-Modal Content', status: 'warning', message: `Limited content formats (${modalCount} types). Mix text with images, lists, tables, video.`, tip: 'Pages combining text, images, video, and structured data see 156% higher AI selection rates vs text-only. Add more content formats.', category: CAT, weight: 4, score: 2 });
  } else {
    checks.push({ name: 'Multi-Modal Content', status: 'warning', message: 'Text-only content — no images, lists, or media.', tip: 'Multi-modal content has +317% selection rate in AI search. Add images, lists, tables, or video to complement your text.', category: CAT, weight: 4, score: 0 });
  }

  // ── AI crawler access (robots meta) ──
  const robotsMeta = ($('meta[name="robots"]').attr('content') || '').toLowerCase();
  const maxSnippet = robotsMeta.includes('max-snippet');
  const nosnippet = robotsMeta.includes('nosnippet');
  const maxImagePreview = robotsMeta.includes('max-image-preview');

  if (nosnippet) {
    checks.push({ name: 'AI Snippet Access', status: 'fail', message: 'nosnippet set — AI Overviews cannot use your content.', tip: 'Remove nosnippet if you want to appear in Google AI Overviews. This also blocks regular featured snippets.', category: CAT, weight: 5, score: 0 });
  } else if (maxSnippet && !robotsMeta.includes('max-snippet:-1')) {
    checks.push({ name: 'AI Snippet Access', status: 'warning', message: 'max-snippet is restricted — limits AI Overview inclusion.', tip: 'Set max-snippet:-1 and max-image-preview:large to maximize visibility in Google AI Overviews and featured snippets.', category: CAT, weight: 5, score: 2 });
  } else {
    checks.push({ name: 'AI Snippet Access', status: 'pass', message: 'No snippet restrictions — content available for AI Overviews.', category: CAT, weight: 5, score: 5 });
  }

  return checks;
}
