'use client';

import { Plus, BarChart3 } from 'lucide-react';
import Link from 'next/link';

export function MetricsEmpty() {
  return (
    <div className="text-center py-16">
      <div className="mx-auto w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center mb-6">
        <BarChart3 className="w-8 h-8 text-gray-400" />
      </div>
      
      <h3 className="text-lg font-medium text-gray-900 mb-2">
        No impact metrics yet
      </h3>
      
      <p className="text-gray-500 mb-6 max-w-md mx-auto">
        Start tracking your organization&rsquo;s impact by creating your first metric. Set targets, monitor progress, and measure success with auto-scoring.
      </p>
      
      <Link
        href="/impact-metrics/create"
        className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-hover transition-colors"
      >
        <Plus className="w-4 h-4" />
        New Metric
      </Link>
    </div>
  );
}