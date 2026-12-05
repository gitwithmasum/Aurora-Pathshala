'use client';

import React, { useRef, useState } from 'react';
import { PenTool, Upload, Trash2, CheckCircle2, RotateCcw } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { uploadSchoolMedia } from '@/lib/supabase/media-storage';
import { compressAnnexImage } from './profile-store';

interface DigitalSignaturePadProps {
  signatureUrl: string;
  onChange: (dataUrl: string) => void;
}

export const DigitalSignaturePad: React.FC<DigitalSignaturePadProps> = ({
  signatureUrl,
  onChange,
}) => {
  const { activeSchool, isDemoMode } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [drawing, setDrawing] = useState(false);
  const [hasStroke, setHasStroke] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [mode, setMode] = useState<'preview' | 'draw'>(signatureUrl ? 'preview' : 'draw');

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    setDrawing(true);
    setHasStroke(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    setDrawing(false);
  };

  const handleClearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasStroke(false);
  };

  const handleSaveCanvas = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasStroke) return;
    setUploading(true);
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const uploaded = await uploadSchoolMedia(dataUrl, {
        schoolId: !isDemoMode ? activeSchool?.schoolId : null,
        folder: 'signatures',
        preservePng: true,
      });
      onChange(uploaded.url);
      setMode('preview');
    } finally {
      setUploading(false);
    }
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadSchoolMedia(file, {
        schoolId: !isDemoMode ? activeSchool?.schoolId : null,
        folder: 'signatures',
        maxDim: 480,
        preservePng: true,
      });
      onChange(uploaded.url);
      setMode('preview');
    } catch {
      try {
        const compressed = await compressAnnexImage(file, 480);
        onChange(compressed);
        setMode('preview');
      } catch {
        // ignore
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-black text-[var(--text-main)] flex items-center gap-1.5">
            <PenTool className="w-3.5 h-3.5 text-[var(--primary)]" />
            <span>Official Digital Signature Vault</span>
          </h4>
          <p className="text-[11px] text-[var(--text-muted)]">
            Used on Admit Cards, Marksheets, TC, Character Certificates &amp; Fee Receipts
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMode(mode === 'draw' ? 'preview' : 'draw')}
            className="px-3 py-1.5 rounded-full text-[11px] font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] hover:border-[var(--primary)] transition-colors"
          >
            {mode === 'draw' ? 'View Saved' : 'Draw Signature'}
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-1.5 rounded-full text-[11px] font-bold bg-[var(--primary)]/15 text-[var(--primary)] border border-[var(--primary)]/35 hover:bg-[var(--primary)] hover:text-white flex items-center gap-1 transition-colors"
          >
            <Upload className="w-3 h-3" />
            <span>Upload PNG</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => void handleUploadFile(e)}
            className="hidden"
          />
        </div>
      </div>

      {mode === 'draw' ? (
        <div className="space-y-2.5">
          <div className="rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-white p-2 overflow-hidden">
            <canvas
              ref={canvasRef}
              width={560}
              height={150}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className="w-full h-32 touch-none cursor-crosshair block"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] text-[var(--text-muted)]">
              Draw smoothly with mouse, trackpad, or finger
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClearCanvas}
                className="px-3 py-1.5 rounded-full text-[11px] font-bold border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Clear</span>
              </button>
              <button
                type="button"
                disabled={!hasStroke || uploading}
                onClick={() => void handleSaveCanvas()}
                className="px-3.5 py-1.5 rounded-full text-[11px] font-bold bg-[var(--primary)] text-white shadow-sm disabled:opacity-45 flex items-center gap-1"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{uploading ? 'Saving...' : 'Save Signature'}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-white/95 dark:bg-white/90 p-4 flex flex-col items-center justify-center min-h-[120px] relative">
          {signatureUrl ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={signatureUrl}
                alt="Saved Digital Signature"
                className="max-h-20 w-auto object-contain"
              />
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setMode('draw');
                }}
                className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 transition-colors"
                title="Remove signature"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <div className="text-center space-y-1.5">
              <p className="text-xs font-bold text-slate-600">No digital signature saved yet</p>
              <button
                type="button"
                onClick={() => setMode('draw')}
                className="text-[11px] font-bold text-teal-700 hover:underline"
              >
                Click to draw or upload PNG signature
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
