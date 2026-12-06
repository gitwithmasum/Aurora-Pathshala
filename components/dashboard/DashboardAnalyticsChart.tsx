'use client';

import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { TrendingUp, Wallet, Activity } from 'lucide-react';

export interface RadialRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  color: string;
  trackColor?: string;
  label?: string;
}

export const RadialRing: React.FC<RadialRingProps> = ({
  percent,
  size = 54,
  strokeWidth = 5,
  color,
  trackColor = 'rgba(148, 163, 184, 0.18)',
  label,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center flex-shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{
            transition: 'stroke-dashoffset 0.7s ease-out',
            filter: `drop-shadow(0 0 6px ${color}66)`,
          }}
        />
      </svg>
      <span
        className="absolute text-[10px] font-mono font-black"
        style={{ color }}
      >
        {label ?? `${clamped}%`}
      </span>
    </div>
  );
};

export interface CashflowDataPoint {
  month: string;
  income: number;
  expense: number;
  fees: number;
}

interface ChartProps {
  data: CashflowDataPoint[];
  sessionLabel: string;
  totalIncome: number;
  totalFeesCollected: number;
}

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: string;
}

const GlassChartTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="dark-card-preserve rounded-2xl px-3.5 py-2.5 bg-slate-950/90 backdrop-blur-xl border border-cyan-400/30 shadow-2xl text-xs space-y-1">
      <p className="font-black text-white tracking-wide">{label}</p>
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-300">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: entry.color || '#22d3ee' }}
            />
            <span>{entry.name}</span>
          </span>
          <span className="font-mono font-black text-white">
            ৳{Number(entry.value || 0).toLocaleString()}
          </span>
        </div>
      ))}
    </div>
  );
};

export const DashboardAnalyticsChart: React.FC<ChartProps> = ({
  data,
  sessionLabel,
  totalIncome,
  totalFeesCollected,
}) => {
  const [chartMode, setChartMode] = useState<'cashflow' | 'fees'>('cashflow');

  const formatYAxis = (value: number) => {
    if (value >= 100000) return `৳${(value / 100000).toFixed(1)}L`;
    if (value >= 1000) return `৳${Math.round(value / 1000)}k`;
    return `৳${value}`;
  };

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-6 relative overflow-hidden flex flex-col justify-between">
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-2 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-400 flex items-center justify-center flex-shrink-0">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-black text-sm sm:text-base text-[var(--text-main)] tracking-tight">
              {chartMode === 'cashflow'
                ? 'Campus Cashflow Telemetry (Income vs Expense)'
                : 'Monthly Student Fee Inflow Velocity'}
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              Session {sessionLabel} • Real-time BDT (৳) institutional ledger analytics
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* iOS Segmented Mode Switcher */}
          <div className="flex items-center p-1 rounded-full bg-black/10 dark:bg-white/[0.04] border border-[var(--border-subtle)] text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setChartMode('cashflow')}
              className={`px-3 py-1 rounded-full flex items-center gap-1 border transition-all ${
                chartMode === 'cashflow'
                  ? 'bg-cyan-500/15 text-cyan-400 border-cyan-400/40 shadow-sm'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              <TrendingUp className="w-3 h-3" />
              <span>Cashflow</span>
            </button>
            <button
              type="button"
              onClick={() => setChartMode('fees')}
              className={`px-3 py-1 rounded-full flex items-center gap-1 border transition-all ${
                chartMode === 'fees'
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-400/40 shadow-sm'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              <Wallet className="w-3 h-3" />
              <span>Fee Inflow</span>
            </button>
          </div>

          <span className="px-3 py-1.5 rounded-full text-[11px] font-mono font-black bg-emerald-500/15 text-emerald-400 border border-emerald-400/30">
            {chartMode === 'cashflow'
              ? `৳${totalIncome.toLocaleString()}`
              : `৳${totalFeesCollected.toLocaleString()}`}
          </span>
        </div>
      </div>

      {/* Interactive Recharts Gradient Area Chart */}
      <div className="w-full h-64 pt-2">
        <ResponsiveContainer width="100%" height="100%" debounce={150}>
          <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="dashIncomeGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.45} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="dashExpenseGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.38} />
                <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="dashFeesGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.5} />
                <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.03} />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(148, 163, 184, 0.14)"
              vertical={false}
            />
            <XAxis
              dataKey="month"
              tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 700 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tickFormatter={formatYAxis}
              tick={{ fill: '#94a3b8', fontSize: 10.5, fontFamily: 'monospace' }}
              axisLine={false}
              tickLine={false}
              width={56}
            />
            <Tooltip content={<GlassChartTooltip />} />

            {chartMode === 'cashflow' ? (
              <>
                <Area
                  type="monotone"
                  dataKey="income"
                  name="Revenue"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#dashIncomeGrad)"
                  activeDot={{ r: 5, fill: '#10b981', stroke: '#ffffff', strokeWidth: 2 }}
                />
                <Area
                  type="monotone"
                  dataKey="expense"
                  name="Expenses"
                  stroke="#f43f5e"
                  strokeWidth={2.5}
                  fill="url(#dashExpenseGrad)"
                  activeDot={{ r: 5, fill: '#f43f5e', stroke: '#ffffff', strokeWidth: 2 }}
                />
              </>
            ) : (
              <Area
                type="monotone"
                dataKey="fees"
                name="Student Fees"
                stroke="#22d3ee"
                strokeWidth={3}
                fill="url(#dashFeesGrad)"
                activeDot={{ r: 5.5, fill: '#22d3ee', stroke: '#ffffff', strokeWidth: 2 }}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
