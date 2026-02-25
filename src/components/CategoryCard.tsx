'use client';

import { useState } from 'react';
import type { CategoryResult } from '@/lib/types';

interface CategoryCardProps {
  category: CategoryResult;
  isLocked?: boolean;
}

export default function CategoryCard({ category, isLocked = false }: CategoryCardProps) {
  const [expanded, setExpanded] = useState(false);

  const getBarColor = (pct: number) => {
    if (pct >= 80) return 'bg-green-500';
    if (pct >= 60) return 'bg-yellow-500';
    if (pct >= 40) return 'bg-orange-500';
    return 'bg-red-500';
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pass': return <span className="text-green-400 mr-2 flex-shrink-0">&#10003;</span>;
      case 'warning': return <span className="text-yellow-400 mr-2 flex-shrink-0">&#9888;</span>;
      case 'fail': return <span className="text-red-400 mr-2 flex-shrink-0">&#10007;</span>;
      default: return null;
    }
  };

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 hover:border-slate-600 transition-colors">
      <button
        onClick={() => !isLocked && setExpanded(!expanded)}
        className="w-full text-left"
        disabled={isLocked}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-white font-semibold text-lg">{category.name}</h3>
          <div className="flex items-center gap-3">
            <span className={`text-sm font-bold ${
              category.percentage >= 80 ? 'text-green-400' :
              category.percentage >= 60 ? 'text-yellow-400' :
              category.percentage >= 40 ? 'text-orange-400' : 'text-red-400'
            }`}>
              {category.percentage}%
            </span>
            {!isLocked && (
              <svg
                className={`w-5 h-5 text-gray-400 transition-transform ${expanded ? 'rotate-180' : ''}`}
                fill="none" viewBox="0 0 24 24" stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            )}
            {isLocked && (
              <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            )}
          </div>
        </div>
        <div className="w-full bg-slate-700 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all duration-700 ${getBarColor(category.percentage)}`}
            style={{ width: `${category.percentage}%` }}
          />
        </div>
      </button>

      {expanded && !isLocked && (
        <div className="mt-4 space-y-3">
          {category.checks.map((check, idx) => (
            <div key={idx} className="border-t border-slate-700 pt-3">
              <div className="flex items-start">
                {getStatusIcon(check.status)}
                <div className="flex-1">
                  <div className="flex justify-between items-center">
                    <span className="text-white text-sm font-medium">{check.name}</span>
                  </div>
                  <p className="text-gray-400 text-sm mt-0.5">{check.message}</p>
                  {check.tip && (
                    <div className="mt-2 bg-slate-900/50 border border-slate-600 rounded-lg p-3">
                      <p className="text-blue-300 text-sm">
                        <span className="font-semibold">Tip: </span>
                        {check.tip}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
