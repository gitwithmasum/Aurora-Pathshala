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
      colorClass: 'text-blue-400 bg-blue-500/15 border-blue-400/30',
      glowClass: 'group-hover:shadow-[0_0_25px_rgba(37,99,235,0.25)]',
      sparklineColor: '#2563EB',
    },
    {
      id: 'present',
      label: 'Present Today',
      value: sampleDashboardStats.presentToday.toLocaleString(),
      change: sampleDashboardStats.presentGrowth,
      isPositive: true,
      icon: CheckCircle2,
      colorClass: 'text-emerald-400 bg-emerald-500/15 border-emerald-400/30',
      glowClass: 'group-hover:shadow-[0_0_25px_rgba(16,185,129,0.25)]',
      sparklineColor: '#10B981',
    },
    {
      id: 'pending',
      label: 'Pending Fees',
      value: sampleDashboardStats.pendingFees.toLocaleString(),
      change: sampleDashboardStats.pendingFeesTrend,
      isPositive: false,
      icon: Wallet,
      colorClass: 'text-amber-400 bg-amber-500/15 border-amber-400/30',
      glowClass: 'group-hover:shadow-[0_0_25px_rgba(245,158,11,0.25)]',
      sparklineColor: '#F59E0B',
    },
    {
      id: 'staff',
      label: 'Active Staff',
      value: sampleDashboardStats.activeStaff.toLocaleString(),
      change: sampleDashboardStats.staffGrowth,
      isPositive: true,
      icon: UserCheck,
      colorClass: 'text-purple-400 bg-purple-500/15 border-purple-400/30',
      glowClass: 'group-hover:shadow-[0_0_25px_rgba(139,92,246,0.25)]',
      sparklineColor: '#8B5CF6',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
      {stats.map((stat) => {
        const IconComponent = stat.icon;
        return (
          <div
            key={stat.id}
            className={`glass-panel group rounded-3xl p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[var(--primary)] flex items-center justify-between relative overflow-hidden ${stat.glowClass}`}
          >
            {/* Subtle light reflection on top */}
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />

            <div className="flex items-center space-x-3.5">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center border shadow-lg transition-transform duration-300 group-hover:scale-110 ${stat.colorClass}`}
              >
                <IconComponent className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[var(--text-muted)] tracking-wide">{stat.label}</p>
                <div className="flex items-baseline space-x-2 mt-0.5">
                  <h3 className="text-2xl sm:text-3xl font-black text-[var(--text-main)] tracking-tight">
                    {stat.value}
                  </h3>
                  <span
                    className={`inline-flex items-center text-[11px] font-black px-1.5 py-0.5 rounded-md ${
                      stat.isPositive ? 'text-emerald-500 bg-emerald-500/10' : 'text-red-500 bg-red-500/10'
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
            <div className="w-16 h-9 hidden xl:flex items-center justify-end opacity-75 group-hover:opacity-100 transition-opacity">
              <svg viewBox="0 0 60 25" className="w-full h-full">
                <path
                  d={
                    stat.isPositive
                      ? 'M 2 20 Q 20 8, 35 15 T 58 4'
                      : 'M 2 5 Q 20 18, 35 10 T 58 22'
                  }
                  fill="none"
                  stroke={stat.sparklineColor}
                  strokeWidth="2.8"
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
