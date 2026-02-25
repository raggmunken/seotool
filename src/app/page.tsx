'use client';

import { useState } from 'react';
import type { SeoAnalysisResult } from '@/lib/types';
import ScoreGauge from '@/components/ScoreGauge';
import CategoryCard from '@/components/CategoryCard';
import EmailGate from '@/components/EmailGate';

export default function Home() {
  const [url, setUrl] = useState('');
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<SeoAnalysisResult | null>(null);
  const [unlocked, setUnlocked] = useState(false);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setError('');
    setLoading(true);
    setResult(null);
    setUnlocked(false);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim(), keyword: keyword.trim() || undefined }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Analysis failed. Please try again.');
        return;
      }

      setResult(data);
    } catch {
      setError('Network error. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  // Show first 4 categories as preview, rest locked behind email
  const previewCategories = result?.categories.slice(0, 4) || [];
  const lockedCategories = result?.categories.slice(4) || [];

  const failCount = result?.categories.flatMap(c => c.checks).filter(c => c.status === 'fail').length || 0;
  const warnCount = result?.categories.flatMap(c => c.checks).filter(c => c.status === 'warning').length || 0;
  const passCount = result?.categories.flatMap(c => c.checks).filter(c => c.status === 'pass').length || 0;

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <span className="text-white font-bold text-xl">SEO Analyzer</span>
          </div>
          <span className="text-gray-500 text-sm">Free On-Page Analysis</span>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-4 pt-16 pb-12 text-center">
        <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
          Analyze Your Website&apos;s SEO
        </h1>
        <p className="text-gray-400 text-lg max-w-2xl mx-auto mb-10">
          Get an instant SEO score with actionable tips to improve your search engine rankings. Paste any URL to start.
        </p>

        {/* URL Input Form */}
        <form onSubmit={handleAnalyze} className="max-w-2xl mx-auto">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2">
                <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                </svg>
              </div>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Enter website URL (e.g., example.com)"
                className="w-full pl-12 pr-4 py-4 bg-slate-800 border border-slate-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg"
                disabled={loading}
              />
            </div>
            <button
              type="submit"
              disabled={loading || !url.trim()}
              className="px-8 py-4 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-gray-500 text-white font-semibold rounded-xl transition-all text-lg whitespace-nowrap"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Analyzing...
                </span>
              ) : (
                'Analyze'
              )}
            </button>
          </div>
          <div className="mt-3 relative">
            <div className="absolute left-4 top-1/2 -translate-y-1/2">
              <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Target keyword (optional, e.g., best running shoes)"
              className="w-full pl-11 pr-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              disabled={loading}
            />
          </div>
        </form>

        {error && (
          <div className="max-w-2xl mx-auto mt-4 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm">
            {error}
          </div>
        )}
      </section>

      {/* Results Section */}
      {result && (
        <section className="max-w-6xl mx-auto px-4 pb-20 animate-fade-in">
          {/* Score Overview */}
          <div className="bg-slate-800/30 border border-slate-700 rounded-2xl p-8 mb-8">
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="relative">
                <ScoreGauge score={result.overallScore} grade={result.grade} />
              </div>
              <div className="flex-1 text-center md:text-left">
                <h2 className="text-2xl font-bold text-white mb-2">
                  SEO Score: {result.overallScore}/100
                </h2>
                <p className="text-gray-400 mb-4">{result.summary}</p>
                <div className="flex flex-wrap gap-4 justify-center md:justify-start">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-red-500" />
                    <span className="text-gray-300 text-sm">{failCount} Critical</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-yellow-500" />
                    <span className="text-gray-300 text-sm">{warnCount} Warnings</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-green-500" />
                    <span className="text-gray-300 text-sm">{passCount} Passed</span>
                  </div>
                </div>
                <p className="text-gray-500 text-xs mt-3">
                  Analyzed: {result.url}{result.keyword ? ` | Keyword: "${result.keyword}"` : ''}
                </p>
              </div>
            </div>
          </div>

          {/* Category Breakdown - Preview */}
          <h3 className="text-xl font-bold text-white mb-4">Detailed Breakdown</h3>
          <div className="grid gap-4 mb-4">
            {previewCategories.map((cat) => (
              <CategoryCard key={cat.name} category={cat} />
            ))}
          </div>

          {/* Locked Categories + Email Gate */}
          {!unlocked && lockedCategories.length > 0 && (
            <div className="relative">
              <div className="grid gap-4 opacity-40 blur-[2px] pointer-events-none select-none">
                {lockedCategories.map((cat) => (
                  <CategoryCard key={cat.name} category={cat} isLocked />
                ))}
              </div>
              <EmailGate url={result.url} onUnlock={() => setUnlocked(true)} />
            </div>
          )}

          {/* Unlocked Categories */}
          {unlocked && lockedCategories.length > 0 && (
            <div className="grid gap-4 animate-fade-in">
              {lockedCategories.map((cat) => (
                <CategoryCard key={cat.name} category={cat} />
              ))}
            </div>
          )}

          {/* Top Recommendations */}
          <div className="mt-8 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-2xl p-6">
            <h3 className="text-lg font-bold text-white mb-4">
              Top Recommendations
            </h3>
            <div className="space-y-3">
              {result.categories
                .flatMap(c => c.checks)
                .filter(c => c.status === 'fail' && c.tip)
                .slice(0, unlocked ? 10 : 3)
                .map((check, idx) => (
                  <div key={idx} className="flex items-start gap-3 bg-slate-800/50 rounded-lg p-4">
                    <span className="text-red-400 mt-0.5 flex-shrink-0 font-bold">{idx + 1}.</span>
                    <div>
                      <p className="text-white font-medium text-sm">{check.name}</p>
                      <p className="text-gray-400 text-sm mt-1">{check.tip}</p>
                    </div>
                  </div>
                ))}
              {result.categories
                .flatMap(c => c.checks)
                .filter(c => c.status === 'warning' && c.tip)
                .slice(0, unlocked ? 10 : 2)
                .map((check, idx) => (
                  <div key={`w-${idx}`} className="flex items-start gap-3 bg-slate-800/50 rounded-lg p-4">
                    <span className="text-yellow-400 mt-0.5 flex-shrink-0 font-bold">
                      {(result.categories.flatMap(c => c.checks).filter(c => c.status === 'fail' && c.tip).slice(0, unlocked ? 10 : 3).length) + idx + 1}.
                    </span>
                    <div>
                      <p className="text-white font-medium text-sm">{check.name}</p>
                      <p className="text-gray-400 text-sm mt-1">{check.tip}</p>
                    </div>
                  </div>
                ))}
              {!unlocked && (
                <p className="text-gray-500 text-sm text-center mt-2">
                  Enter your email above to see all recommendations...
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Features Section (shown when no results) */}
      {!result && !loading && (
        <section className="max-w-6xl mx-auto px-4 pb-20">
          <div className="grid md:grid-cols-3 gap-6 mt-8">
            <div className="bg-slate-800/30 border border-slate-700 rounded-xl p-6 text-center">
              <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-white font-semibold mb-2">130+ SEO Checks</h3>
              <p className="text-gray-400 text-sm">14 categories covering Google, Bing, and AI search engine ranking factors.</p>
            </div>
            <div className="bg-slate-800/30 border border-slate-700 rounded-xl p-6 text-center">
              <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h3 className="text-white font-semibold mb-2">Instant Results</h3>
              <p className="text-gray-400 text-sm">Get your SEO score in seconds. No sign-up required for the preview.</p>
            </div>
            <div className="bg-slate-800/30 border border-slate-700 rounded-xl p-6 text-center">
              <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              <h3 className="text-white font-semibold mb-2">Actionable Tips</h3>
              <p className="text-gray-400 text-sm">Every issue comes with a clear explanation and specific fix recommendation.</p>
            </div>
          </div>

          {/* What We Check */}
          <div className="mt-16">
            <h2 className="text-2xl font-bold text-white text-center mb-8">What We Analyze</h2>
            <div className="grid md:grid-cols-4 gap-4">
              {[
                { name: 'Meta Tags', desc: 'Title, description, viewport, robots, X-Robots-Tag, charset' },
                { name: 'Headings & Structure', desc: 'H1-H6 hierarchy, semantic HTML5, heading density' },
                { name: 'Content Quality', desc: 'Word count, readability, freshness signals, Q&A format' },
                { name: 'Keyword Optimization', desc: 'Keyword in title, H1, URL, density, first 100 words, alt text' },
                { name: 'Schema & Rich Results', desc: 'JSON-LD, Microdata, FAQ/Article/Product schema types' },
                { name: 'Links', desc: 'Internal, external, anchor text, nofollow ratio, link count' },
                { name: 'Images', desc: 'Alt text, dimensions (CLS), WebP/AVIF, srcset, lazy loading' },
                { name: 'Social & OG', desc: 'Open Graph, Twitter Cards, OG image dimensions, locale' },
                { name: 'Technical SEO', desc: 'HTTPS, canonical, TTFB, trust pages, analytics, cookies' },
                { name: 'Crawlability & Indexing', desc: 'robots.txt, sitemap, llms.txt, AI crawlers, RSS feeds' },
                { name: 'Performance', desc: 'DOM size, render-blocking, resource hints, font loading' },
                { name: 'Security', desc: 'HSTS, CSP, mixed content, X-Frame-Options, Referrer-Policy' },
                { name: 'Accessibility', desc: 'Skip nav, ARIA, form labels, popups, video captions' },
                { name: 'AI & Search Readiness', desc: 'AI citation signals, E-E-A-T, BLUF, Q&A, multi-modal' },
              ].map((item) => (
                <div key={item.name} className="bg-slate-800/20 border border-slate-700/50 rounded-lg p-4">
                  <h4 className="text-white font-medium text-sm mb-1">{item.name}</h4>
                  <p className="text-gray-500 text-xs">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="border-t border-slate-800 py-6">
        <div className="max-w-6xl mx-auto px-4 text-center text-gray-500 text-sm">
          <p>SEO Analyzer - Free On-Page SEO Analysis Tool</p>
        </div>
      </footer>
    </div>
  );
}
