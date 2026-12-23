import { useEffect, useState } from 'react';
import { loadBand, type LoadedBand } from '../content';
import type { Band } from '../engine/types';

export function useBand(band: Band | null | undefined): LoadedBand | null {
  const [data, setData] = useState<LoadedBand | null>(null);
  useEffect(() => { let live = true; if (band) void loadBand(band).then((d) => { if (live) setData(d); }); return () => { live = false; }; }, [band]);
  return data && data.band === band ? data : null;
}
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
