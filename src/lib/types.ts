export interface SeoAnalysisResult {
  url: string;
  keyword?: string;
  fetchedAt: string;
  overallScore: number;
  grade: string;
  categories: CategoryResult[];
  summary: string;
}

export interface CategoryResult {
  name: string;
  score: number;
  maxScore: number;
  percentage: number;
  checks: CheckResult[];
}

export interface CheckResult {
  name: string;
  status: 'pass' | 'warning' | 'fail';
  message: string;
  tip?: string;
  category: string;
  weight: number;
  score: number;
}

export interface PageData {
  url: string;
  html: string;
  statusCode: number;
  redirectUrl?: string;
  responseTime: number;
  headers: Record<string, string>;
  isHttps: boolean;
  keyword?: string;
  robotsTxt?: string;
  sitemapExists?: boolean;
  llmsTxt?: string;
}
