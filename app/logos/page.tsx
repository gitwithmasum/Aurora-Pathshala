'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Sparkles, Download, Layers } from 'lucide-react';

export default function LogosShowcasePage() {
  const [selectedLogo, setSelectedLogo] = useState<number>(1);
  const [bgMode, setBgMode] = useState<'light' | 'dark'>('dark');

  const logoSamples = [
    {
      id: 1,
      title: 'Featured: 3D Metallic Aurora & Golden Pathshala',
      badge: 'Official Design ⭐ Top Choice',
      description: 'Futuristic silver chrome 3D letter "A" embracing an open golden book at its root, circled by a golden orbital ring with a radiant shining star, accompanied by bold golden "Pathshala" and graduation cap.',
      imageSrc: '/logos/aurora_pathshala_brand.png',
      tags: ['3D Chrome', 'Gold Orbit', 'Graduation Cap', 'Modern Brand'],
    },
    {
      id: 2,
      title: 'Sample 02: Minimalist Tech Monogram (A + P)',
      badge: 'Modern & Clean',
      description: 'Origami-inspired geometric blend of letter "A" and "P" with an open book and glowing Polaris star. Perfect for mobile apps, favicons, and modern SaaS dashboards.',
      imageSrc: '/logos/sample_2_minimalist.jpg',
      tags: ['Minimalist', 'Monogram', 'SaaS App Icon', 'Vector'],
    },
    {
      id: 3,
      title: 'Sample 03: The Royal Aurora Shield Crest',
      badge: 'Traditional & Majestic',
      description: 'Classic university shield crest combining an open book with glowing emerald & turquoise aurora ribbons rising into an eternal flame of knowledge, framed with golden laurel leaves.',
      imageSrc: '/logos/aurora_pathshala_logo.jpg',
      tags: ['Crest', 'Traditional', 'Gold & Emerald', 'Official Seal'],
    },
  ];

  return (
    <div
      className={`min-h-screen transition-colors duration-300 p-6 sm:p-10 ${
        bgMode === 'dark' ? 'bg-[#05161A] text-white' : 'bg-[#F3F8FC] text-slate-900'
      }`}
    >
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <Link
              href="/"
              className="inline-flex items-center space-x-1.5 text-xs font-semibold text-emerald-400 hover:underline mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to School OS</span>
            </Link>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-2">
              <Sparkles className="w-7 h-7 text-amber-400" />
              <span>Aurora Pathshala — Official Logo Samples</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Select and preview the brand identity concepts for Aurora Pathshala ERP.
            </p>
          </div>

          {/* Background Toggle */}
          <div className="flex items-center space-x-2 p-1 rounded-2xl bg-white/5 border border-white/10 text-xs font-bold">
            <button
              onClick={() => setBgMode('dark')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                bgMode === 'dark' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              Hybrid Aurora (Dark)
            </button>
            <button
              onClick={() => setBgMode('light')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                bgMode === 'light' ? 'bg-white text-slate-900 shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              White Mode
            </button>
          </div>
        </div>

        {/* Samples Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {logoSamples.map((sample) => (
            <div
              key={sample.id}
              onClick={() => setSelectedLogo(sample.id)}
              className={`rounded-3xl p-5 border cursor-pointer transition-all duration-300 flex flex-col justify-between ${
                selectedLogo === sample.id
                  ? 'border-emerald-400 ring-2 ring-emerald-400/50 shadow-2xl bg-white/10'
                  : 'border-white/10 bg-white/5 hover:border-emerald-500/40 hover:bg-white/10'
              }`}
            >
              <div>
                {/* Visual Image Preview */}
                <div className="w-full aspect-[16/10] rounded-2xl bg-white p-2.5 flex items-center justify-center overflow-hidden shadow-inner mb-4 relative group">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={sample.imageSrc}
                    alt={sample.title}
                    className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      // Fallback to sample 1 if sample 2 or 3 not copied yet
                      (e.target as HTMLImageElement).src = '/logos/aurora_pathshala_logo.jpg';
                    }}
                  />
                  {selectedLogo === sample.id && (
                    <span className="absolute top-3 right-3 w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      {sample.badge}
                    </span>
                    <span className="text-xs font-mono text-slate-400">Sample #{sample.id}</span>
                  </div>
                  <h3 className="font-extrabold text-base tracking-tight">{sample.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{sample.description}</p>
                </div>
              </div>

              {/* Tags */}
              <div className="pt-4 mt-4 border-t border-white/10 flex flex-wrap gap-1.5">
                {sample.tags.map((t) => (
                  <span key={t} className="text-[10px] px-2 py-0.5 rounded-lg bg-white/5 text-slate-300">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Live Application Preview Mockup */}
        <div className="rounded-3xl p-6 sm:p-8 border border-white/10 bg-white/5 backdrop-blur-xl">
          <div className="flex items-center justify-between pb-4 mb-6 border-b border-white/10">
            <div>
              <h2 className="text-lg font-bold">Live Identity Mockup Preview</h2>
              <p className="text-xs text-slate-400">
                How Sample #{selectedLogo} appears in the school header and student credentials
              </p>
            </div>
            <span className="text-xs font-bold text-amber-400 bg-amber-400/10 px-3 py-1 rounded-full border border-amber-400/20">
              Interactive Mockup
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            {/* Header Badge Mockup */}
            <div className="p-4 rounded-2xl bg-black/40 border border-white/10 flex items-center space-x-4">
              <div className="w-12 h-12 rounded-2xl bg-white p-1 overflow-hidden shadow-lg flex-shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logoSamples[selectedLogo - 1].imageSrc}
                  alt="Badge Mockup"
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/logos/aurora_pathshala_logo.jpg';
                  }}
                />
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-white">Aurora Pathshala</h4>
                <p className="text-[11px] text-emerald-400">অরোরা পাঠশালা • Learn • Grow • Excel</p>
                <span className="text-[10px] text-slate-400">Institutional School Management OS</span>
              </div>
            </div>

            {/* School Certificate Seal Mockup */}
            <div className="p-4 rounded-2xl bg-amber-50 text-slate-900 border border-amber-200 flex items-center space-x-4">
              <div className="w-12 h-12 rounded-full border-2 border-amber-600/40 p-1 bg-white overflow-hidden shadow flex-shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logoSamples[selectedLogo - 1].imageSrc}
                  alt="Seal Mockup"
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/logos/aurora_pathshala_logo.jpg';
                  }}
                />
              </div>
              <div className="text-xs">
                <span className="font-bold text-amber-800 uppercase block tracking-wider text-[10px]">Official Seal</span>
                <strong className="text-teal-950 font-bold block">Academic Progress & Testimonial</strong>
                <p className="text-[10px] text-slate-600">Issued by Academic Council, Aurora Pathshala</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
