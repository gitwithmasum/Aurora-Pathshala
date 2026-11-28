'use client';

import React from 'react';
import { Users, CheckCircle2, Wallet, UserCheck, TrendingUp, TrendingDown } from 'lucide-react';
import { sampleDashboardStats } from '@/lib/data/initial-data';

export const StatCards: React.FC = () => {
  const stats = [
    {
      id: 'students',
      label: 'Total Students',
      value: sampleDashboardStats.totalStudents.toLocaleString(),
      change: sampleDashboardStats.studentsGrowth,
      isPositive: true,
      icon: Users,
      colorClass: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
      sparklineColor: '#2563EB',
    },
    {
      id: 'present',
      label: 'Present Today',
      value: sampleDashboardStats.presentToday.toLocaleString(),
      change: sampleDashboardStats.presentGrowth,
      isPositive: true,
      icon: CheckCircle2,
      colorClass: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
      sparklineColor: '#10B981',
    },
    {
      id: 'pending',
      label: 'Pending Fees',
      value: sampleDashboardStats.pendingFees.toLocaleString(),
      change: sampleDashboardStats.pendingFeesTrend,
      isPositive: false,
      icon: Wallet,
      colorClass: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
      sparklineColor: '#F59E0B',
    },
    {
      id: 'staff',
      label: 'Active Staff',
      value: sampleDashboardStats.activeStaff.toLocaleString(),
      change: sampleDashboardStats.staffGrowth,
      isPositive: true,
      icon: UserCheck,
      colorClass: 'text-purple-500 bg-purple-500/10 border-purple-500/20',
      sparklineColor: '#8B5CF6',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat) => {
        const IconComponent = stat.icon;
        return (
          <div
            key={stat.id}
            className="glass-panel rounded-2xl p-4 transition-all duration-300 hover:translate-y-[-2px] flex items-center justify-between"
          >
            <div className="flex items-center space-x-3.5">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center border shadow-inner ${stat.colorClass}`}
              >
                <IconComponent className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-[var(--text-muted)]">{stat.label}</p>
                <div className="flex items-baseline space-x-2 mt-0.5">
                  <h3 className="text-xl sm:text-2xl font-extrabold text-[var(--text-main)] tracking-tight">
                    {stat.value}
                  </h3>
                  <span
                    className={`inline-flex items-center text-[11px] font-bold ${
                      stat.isPositive ? 'text-emerald-500' : 'text-red-500'
                    }`}
                  >
                    {stat.isPositive ? (
                      <TrendingUp className="w-3 h-3 mr-0.5 inline" />
                    ) : (
                      <TrendingDown className="w-3 h-3 mr-0.5 inline" />
                    )}
                    {stat.change}
                  </span>
                </div>
              </div>
            </div>

            {/* Sparkline mini-indicator */}
            <div className="w-16 h-8 hidden xl:flex items-center justify-end">
              <svg viewBox="0 0 60 25" className="w-full h-full opacity-70">
                <path
                  d={
                    stat.isPositive
                      ? 'M 2 20 Q 20 8, 35 15 T 58 4'
                      : 'M 2 5 Q 20 18, 35 10 T 58 22'
                  }
                  fill="none"
                  stroke={stat.sparklineColor}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>
        );
      })}
    </div>
  );
};
