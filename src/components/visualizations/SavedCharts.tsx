'use client';

import { useState } from 'react';
import { MoreHorizontal, Edit, Eye, Share2, Trash2, Copy } from 'lucide-react';
import { ChartConfig, CHART_TYPES } from '@/types/visualization';
import { formatDistanceToNow } from 'date-fns';
import { ChartPreview } from './ChartPreview';
import { useToast } from '@/components/ui/Toast';
import { useModal } from '@/components/ui/Modal';

interface SavedChartsProps {
  charts: ChartConfig[];
  onEdit: (chart: ChartConfig) => void;
  onDuplicate: (chart: ChartConfig) => Promise<{ success: boolean; error?: string }>;
  onDelete: (chartId: string) => Promise<{ success: boolean; error?: string }>;
  onShare: (chart: ChartConfig) => Promise<{ success: boolean; error?: string }>;
}

export function SavedCharts({ charts, onEdit, onDuplicate, onDelete, onShare }: SavedChartsProps) {
  const { askConfirm } = useModal();
  const { addToast } = useToast();
  const [showActions, setShowActions] = useState<string | null>(null);
  const [previewChart, setPreviewChart] = useState<ChartConfig | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const getChartTypeInfo = (type: string) => {
    return CHART_TYPES[type as keyof typeof CHART_TYPES] || {
      name: 'Unknown',
      description: 'Chart type',
      requiredAxes: []
    };
  };

  const formatUploadDate = (dateString: string | undefined) => {
    if (!dateString) return 'Recently';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'Recently';
      return formatDistanceToNow(date, { addSuffix: true });
    } catch {
      return 'Recently';
    }
  };

  const handleAction = async (action: string, chart: ChartConfig) => {
    setShowActions(null);
    setActionLoading(`${action}-${chart.id}`);
    
    try {
      switch (action) {
        case 'edit':
          onEdit(chart);
          break;
        case 'duplicate':
          await onDuplicate(chart);
          break;
        case 'delete':
          if (
            await askConfirm({
              title: 'Delete chart',
              description: `"${chart.name}" will be deleted. This can't be undone.`,
              confirmText: 'Delete',
              variant: 'danger',
            })
          ) {
            await onDelete(chart.id);
          }
          break;
        case 'share':
          const result = await onShare(chart);
          if (result.success) {
            addToast({ type: 'success', title: 'Chart link copied' });
          }
          break;
        case 'preview':
          setPreviewChart(chart);
          break;
      }
    } catch (error) {
      console.error(`Failed to ${action} chart:`, error);
    } finally {
      setActionLoading(null);
    }
  };

  if (charts.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="w-12 h-12 mx-auto bg-gray-100 rounded-lg flex items-center justify-center mb-4">
          <MoreHorizontal className="w-6 h-6 text-gray-400" />
        </div>
        
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          No saved charts yet
        </h3>
        
        <p className="text-gray-500 mb-6">
          Create your first chart in the Chart Builder to see it here.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="bg-surface rounded-lg border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Saved Charts</h3>
        </div>
        
        <div className="divide-y divide-gray-200">
          {charts.map((chart, index) => {
            const typeInfo = getChartTypeInfo(chart.type);
            const isLoading = actionLoading?.includes(chart.id || '');
            
            return (
              <div key={chart.id || `chart-${index}`} className="px-4 sm:px-6 py-4 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-start sm:items-center gap-3 sm:gap-4 flex-1 min-w-0">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <h4 className="text-base font-medium text-gray-900 truncate">
                          {chart.name || 'Untitled Chart'}
                        </h4>
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700">
                          {typeInfo.name}
                        </span>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500">
                        <span>{chart.xAxis} {chart.yAxis ? `× ${chart.yAxis}` : ''}</span>
                        <span className="capitalize">{chart.aggregation || 'count'}</span>
                        <span>
                          Updated {formatUploadDate(chart.updatedAt)}
                        </span>
                      </div>
                      
                      {chart.groupBy && (
                        <p className="text-sm text-gray-600 mt-1">
                          Grouped by {chart.groupBy}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="relative ml-2 flex-shrink-0">
                    <button
                      onClick={() => setShowActions(showActions === chart.id ? null : chart.id)}
                      disabled={isLoading}
                      className="p-2 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>

                    {showActions === chart.id && (
                      <>
                        <div 
                          className="fixed inset-0 z-10" 
                          onClick={() => setShowActions(null)}
                        />
                        <div className="absolute right-0 top-full mt-1 w-48 bg-surface rounded-lg shadow-lg border border-gray-200 py-1 z-20">
                          <button
                            onClick={() => handleAction('preview', chart)}
                            className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left"
                          >
                            <Eye className="w-4 h-4" />
                            Preview
                          </button>
                          <button
                            onClick={() => handleAction('edit', chart)}
                            className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left"
                          >
                            <Edit className="w-4 h-4" />
                            Edit
                          </button>
                          <button
                            onClick={() => handleAction('duplicate', chart)}
                            className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left"
                          >
                            <Copy className="w-4 h-4" />
                            Duplicate
                          </button>
                          <button
                            onClick={() => handleAction('share', chart)}
                            className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left"
                          >
                            <Share2 className="w-4 h-4" />
                            Share
                          </button>
                          <div className="border-t border-gray-100 my-1"></div>
                          <button
                            onClick={() => handleAction('delete', chart)}
                            className="flex items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 w-full text-left"
                          >
                            <Trash2 className="w-4 h-4" />
                            Delete
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {previewChart && (
        <div className="fixed inset-0 bg-gray-900/40 dark:bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-surface rounded-lg max-w-6xl w-full max-h-[90vh] overflow-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h3 className="text-lg font-medium text-gray-900">
                  {previewChart.name || 'Untitled Chart'}
                </h3>
                <p className="text-sm text-gray-500 mt-1">
                  {getChartTypeInfo(previewChart.type).name} • {previewChart.aggregation || 'count'} aggregation
                </p>
              </div>
              <button
                onClick={() => setPreviewChart(null)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <span className="text-xl leading-none">×</span>
              </button>
            </div>
            
            <div className="p-6">
              <ChartPreview
                config={previewChart}
                data={[]}
                isEmpty={false}
              />
            </div>
            
            <div className="flex items-center justify-between p-6 border-t border-gray-200">
              <div className="text-sm text-gray-500">
                Chart ID: {previewChart.id || 'N/A'}
              </div>
              
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setPreviewChart(null)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-surface border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    onEdit(previewChart);
                    setPreviewChart(null);
                  }}
                  className="px-4 py-2 text-sm font-medium text-gray-50 bg-gray-900 rounded-lg hover:bg-gray-800 transition-colors"
                >
                  Edit Chart
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}