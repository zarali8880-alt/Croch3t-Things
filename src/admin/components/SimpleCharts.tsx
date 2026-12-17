import React from 'react';
import { formatBDT } from '../../utils/formatters';

interface TrendPoint {
  date: string;
  orders: number;
  revenue: number;
}

export const RevenueBarChart: React.FC<{ data: TrendPoint[] }> = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="h-52 flex items-center justify-center text-sm text-[#493426]/65 border border-dashed border-[#DFC2A9] rounded-xl">
        No sales data recorded in this period yet.
      </div>
    );
  }

  const maxRev = Math.max(...data.map((d) => d.revenue), 1);

  return (
    <div className="space-y-2">
      <div className="h-52 flex items-end gap-1.5 sm:gap-2 pt-4 pb-1 px-2 border-b border-[#E6D3C1] overflow-x-auto">
        {data.map((pt) => {
          const pct = Math.max(4, Math.round((pt.revenue / maxRev) * 100));
          return (
            <div
              key={pt.date}
              className="flex-1 min-w-[22px] flex flex-col items-center gap-1 group"
              title={`${pt.date}: ${formatBDT(pt.revenue)} (${pt.orders} orders)`}
            >
              <span className="text-[10px] text-[#713B13] opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                {formatBDT(pt.revenue)}
              </span>
              <div
                style={{ height: `${pct}%` }}
                className="w-full max-w-[34px] rounded-t-md bg-[#713B13] group-hover:bg-[#48270F] transition-colors"
              />
            </div>
          );
        })}
      </div>
      <div className="flex justify-between text-[10px] text-[#493426]/70 px-1">
        <span>{data[0]?.date}</span>
        <span>{data[data.length - 1]?.date}</span>
      </div>
    </div>
  );
};

interface CategoryMetric {
  category: string;
  unitsSold: number;
  revenue: number;
}

export const CategoryBreakdownChart: React.FC<{ data: CategoryMetric[] }> = ({ data }) => {
  const nonZero = data.filter((d) => d.revenue > 0 || d.unitsSold > 0);
  if (nonZero.length === 0) {
    return (
      <div className="h-52 flex items-center justify-center text-sm text-[#493426]/65 border border-dashed border-[#DFC2A9] rounded-xl">
        Category performance will appear once orders are recorded.
      </div>
    );
  }

  const maxRev = Math.max(...nonZero.map((d) => d.revenue), 1);
  return (
    <div className="space-y-3 pt-2">
      {nonZero.map((row) => (
        <div key={row.category} className="space-y-1">
          <div className="flex justify-between text-xs font-medium text-[#48270F]">
            <span>{row.category}</span>
            <span>
              {formatBDT(row.revenue)} ({row.unitsSold} sold)
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[#F3E5D8] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#713B13]"
              style={{ width: `${Math.max(4, Math.round((row.revenue / maxRev) * 100))}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};
