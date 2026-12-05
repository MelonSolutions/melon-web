'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface BarChartComponentProps {
  data: Array<Record<string, any>>;
  xKey: string;
  yKey: string;
  title?: string;
  color?: string;
  height?: number;
  loading?: boolean;
}

export default function BarChartComponent({
  data,
  xKey,
  yKey,
  title,
  color = '#5B94E5',
  height = 300,
  loading,
}: BarChartComponentProps) {
  if (loading) {
    return (
      <div className="bg-surface rounded-lg border border-gray-200 p-6">
        {title && <div className="h-6 w-48 bg-gray-200 rounded animate-pulse mb-4"></div>}
        <div className={`w-full bg-gray-200 rounded animate-pulse`} style={{ height }}></div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="bg-surface rounded-lg border border-gray-200 p-6">
        {title && <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>}
        <div
          className="flex items-center justify-center text-gray-400 text-sm"
          style={{ height }}
        >
          No data available
        </div>
      </div>
    );
  }

  // Truncate long labels for X-axis
  const truncateLabel = (label: string, maxLength: number = 20) => {
    if (!label) return '';
    const str = String(label);
    return str.length > maxLength ? `${str.substring(0, maxLength)}...` : str;
  };

  return (
    <div className="bg-surface rounded-lg border border-gray-200 p-6">
      {title && <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>}
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 40 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
          <XAxis
            dataKey={xKey}
            tick={{ fontSize: 11 }}
            stroke="var(--color-gray-400)"
            angle={-25}
            textAnchor="end"
            height={60}
            tickFormatter={(value) => truncateLabel(value, 20)}
          />
          <YAxis
            tick={{ fontSize: 12 }}
            stroke="var(--color-gray-400)"
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--chart-tooltip-bg)',
              border: '1px solid var(--chart-tooltip-border)',
              borderRadius: '8px',
              padding: '8px 12px',
            }}
            formatter={(value: number) => [value, '']}
            labelFormatter={(label: string) => String(label)}
          />
          <Legend
            wrapperStyle={{
              paddingTop: '10px',
              fontSize: '13px',
            }}
            iconType="circle"
          />
          <Bar
            dataKey={yKey}
            fill={color}
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
