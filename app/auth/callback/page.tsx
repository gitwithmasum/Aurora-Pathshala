'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Loader2 } from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';

export default function AuthCallbackPage() {
  const router = useRouter();
  const [statusText, setStatusText] = useState('Completing secure Google sign-in...');

  useEffect(() => {
    const finalize = async () => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        router.replace('/');
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const code = params.get('code');

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          setStatusText(`Sign-in error: ${error.message}. Redirecting...`);
          setTimeout(() => router.replace('/'), 1800);
          return;
        }
      }

      router.replace('/');
    };

    void finalize();
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#05161A] text-white">
      <div className="glass-panel rounded-3xl p-8 max-w-sm w-full text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-400 flex items-center justify-center mx-auto">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h1 className="text-base font-black">Aurora Pathshala Cloud Auth</h1>
        <p className="text-xs text-slate-300 flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
          <span>{statusText}</span>
        </p>
      </div>
    </div>
  );
}
