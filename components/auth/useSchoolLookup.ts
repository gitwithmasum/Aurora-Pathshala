'use client';

import { useEffect, useState } from 'react';

export interface SchoolLookupResult {
  status: 'idle' | 'checking' | 'found' | 'not_found';
  name?: string;
  board?: string;
}

export function useSchoolLookup(schoolCode: string): SchoolLookupResult {
  const [result, setResult] = useState<SchoolLookupResult>({ status: 'idle' });

  useEffect(() => {
    const clean = schoolCode.trim().toUpperCase();
    if (clean.length < 3) {
      setResult({ status: 'idle' });
      return;
    }

    const controller = new AbortController();
    setResult({ status: 'checking' });

    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/schools/lookup?code=${encodeURIComponent(clean)}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          setResult({ status: 'idle' });
          return;
        }
        const data = (await res.json()) as {
          found?: boolean;
          name?: string;
          board?: string;
        };
        if (data.found && data.name) {
          setResult({ status: 'found', name: data.name, board: data.board || '' });
        } else {
          setResult({ status: 'not_found' });
        }
      } catch {
        // Ignore aborts / offline network
      }
    }, 340);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [schoolCode]);

  return result;
}
