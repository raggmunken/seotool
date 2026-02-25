import * as cheerio from 'cheerio';
import type { CheckResult, PageData, CategoryResult, SeoAnalysisResult } from './types';
import {
  analyzeMetaTags,
  analyzeHeadings,
  analyzeImages,
  analyzeLinks,
  analyzeSocial,
  analyzeTechnical,
  analyzeContent,
  analyzePerformance,
  analyzeSecurity,
  analyzeAccessibility,
  analyzeSchema,
  analyzeAiReadiness,
  analyzeKeyword,
  analyzeCrawlability,
} from './checks';

// ─── Category ordering (controls display order) ────────────────────────
const CATEGORY_ORDER = [
  'Meta Tags',
  'Headings & Structure',
  'Content Quality',
  'Keyword Optimization',
  'Schema & Structured Data',
  'Links',
  'Images',
  'Social & Open Graph',
  'Technical SEO',
  'Crawlability & Indexing',
  'Performance',
  'Security',
  'Accessibility',
  'AI & Search Readiness',
];

// ─── Scoring ───────────────────────────────────────────────────────────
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

  return CATEGORY_ORDER
    .filter(name => categoryMap.has(name))
    .map(name => {
      const categoryChecks = categoryMap.get(name)!;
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
  const totalChecks = categories.flatMap(c => c.checks).length;

  if (overallScore >= 90) {
    return `Excellent! Your page scores ${overallScore}/100 across ${totalChecks} checks. Well-optimized for Google, Bing, and AI search engines.`;
  }
  if (overallScore >= 70) {
    return `Good SEO (${overallScore}/100 across ${totalChecks} checks), but "${weakest[0]?.name}" needs work. ${failedChecks.length} critical issue(s) to fix.`;
  }
  if (overallScore >= 50) {
    return `Moderate SEO (${overallScore}/100). Focus on "${weakest[0]?.name}" and "${weakest[1]?.name}" first. ${failedChecks.length} critical issue(s) found across ${totalChecks} checks.`;
  }
  return `Your page needs significant work (${overallScore}/100). ${failedChecks.length} critical issues across ${totalChecks} checks. Start with meta tags, headings, and structured data.`;
}

// ─── Main Analysis ─────────────────────────────────────────────────────
export async function analyzeSeo(pageData: PageData): Promise<SeoAnalysisResult> {
  const $ = cheerio.load(pageData.html);

  const allChecks: CheckResult[] = [
    ...analyzeMetaTags($, pageData),
    ...analyzeHeadings($),
    ...analyzeContent($),
    ...analyzeKeyword($, pageData),
    ...analyzeSchema($),
    ...analyzeLinks($, pageData),
    ...analyzeImages($),
    ...analyzeSocial($),
    ...analyzeTechnical($, pageData),
    ...analyzeCrawlability($, pageData),
    ...analyzePerformance($, pageData),
    ...analyzeSecurity(pageData),
    ...analyzeAccessibility($),
    ...analyzeAiReadiness($, pageData),
  ];

  const categories = groupByCategory(allChecks);

  const totalMaxScore = allChecks.reduce((sum, c) => sum + c.weight, 0);
  const totalScore = allChecks.reduce((sum, c) => sum + c.score, 0);
  const overallScore = totalMaxScore > 0 ? Math.round((totalScore / totalMaxScore) * 100) : 0;

  return {
    url: pageData.url,
    keyword: pageData.keyword,
    fetchedAt: new Date().toISOString(),
    overallScore,
    grade: calculateGrade(overallScore),
    categories,
    summary: generateSummary(categories, overallScore),
  };
}
