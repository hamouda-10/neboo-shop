import React, { useEffect, useRef, useState } from 'react';
import { Flavour } from '../data/catalog';

interface PieceData {
  id: number;
  dataUrl: string;
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
  dxToCenterPct: number;
  dyToCenterPct: number;
  distNorm: number;
  rotStart: number;
  floatX: number;
  floatY: number;
  floatRot: number;
  floatDur: number;
  floatDelay: number;
}

interface SplitResult {
  barDataUrl: string;
  pieces: PieceData[];
}

const splitCache = new Map<number, SplitResult>();

function splitBurstImage(img: HTMLImageElement): SplitResult | null {
  try {
    const maxDim = 560;
    const w = Math.min(maxDim, img.naturalWidth || maxDim);
    const h = Math.min(maxDim, img.naturalHeight || maxDim);
    if (w < 32 || h < 32) return null;

    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = w;
    srcCanvas.height = h;
    const ctx = srcCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, w, h);

    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const total = w * h;
    const labels = new Int32Array(total);
    let currentLabel = 0;

    const sizes: number[] = [0];
    const minX: number[] = [0];
    const minY: number[] = [0];
    const maxX: number[] = [0];
    const maxY: number[] = [0];

    const queue = new Int32Array(total);

    for (let i = 0; i < total; i++) {
      if (labels[i] !== 0 || data[i * 4 + 3] < 40) continue;
      currentLabel++;
      let head = 0;
      let tail = 0;
      queue[tail++] = i;
      labels[i] = currentLabel;

      let count = 0;
      let lx = w, ly = h, rx = 0, ry = 0;

      while (head < tail) {
        const idx = queue[head++];
        count++;
        const x = idx % w;
        const y = (idx - x) / w;
        if (x < lx) lx = x;
        if (x > rx) rx = x;
        if (y < ly) ly = y;
        if (y > ry) ry = y;

        // 4-neighbour BFS
        if (x > 0) {
          const n = idx - 1;
          if (labels[n] === 0 && data[n * 4 + 3] >= 40) {
            labels[n] = currentLabel;
            queue[tail++] = n;
          }
        }
        if (x < w - 1) {
          const n = idx + 1;
          if (labels[n] === 0 && data[n * 4 + 3] >= 40) {
            labels[n] = currentLabel;
            queue[tail++] = n;
          }
        }
        if (y > 0) {
          const n = idx - w;
          if (labels[n] === 0 && data[n * 4 + 3] >= 40) {
            labels[n] = currentLabel;
            queue[tail++] = n;
          }
        }
        if (y < h - 1) {
          const n = idx + w;
          if (labels[n] === 0 && data[n * 4 + 3] >= 40) {
            labels[n] = currentLabel;
            queue[tail++] = n;
          }
        }
      }

      sizes.push(count);
      minX.push(lx);
      minY.push(ly);
      maxX.push(rx);
      maxY.push(ry);
    }

    if (currentLabel < 2) return null;

    // Largest connected region = bar + splash
    let barLabel = 1;
    for (let l = 2; l <= currentLabel; l++) {
      if (sizes[l] > sizes[barLabel]) barLabel = l;
    }

    // 3 passes to give soft edge pixels to neighbouring labels
    const nextLabels = new Int32Array(labels);
    for (let pass = 0; pass < 3; pass++) {
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = y * w + x;
          if (labels[idx] !== 0) continue;
          const alpha = data[idx * 4 + 3];
          if (alpha < 4) continue;
          const neighbor =
            labels[idx - 1] || labels[idx + 1] || labels[idx - w] || labels[idx + w];
          if (neighbor) {
            nextLabels[idx] = neighbor;
            if (x < minX[neighbor]) minX[neighbor] = x;
            if (x > maxX[neighbor]) maxX[neighbor] = x;
            if (y < minY[neighbor]) minY[neighbor] = y;
            if (y > maxY[neighbor]) maxY[neighbor] = y;
          }
        }
      }
      labels.set(nextLabels);
    }

    // Filter meaningful floating pieces (> 0.0015% of image)
    const minPieceArea = Math.max(12, Math.floor(total * 0.000015));
    const pieceLabels: number[] = [];
    for (let l = 1; l <= currentLabel; l++) {
      if (l !== barLabel && sizes[l] >= minPieceArea) {
        pieceLabels.push(l);
      }
    }
    // Sort largest first and cap at 20 for optimal 60fps compositor performance
    pieceLabels.sort((a, b) => sizes[b] - sizes[a]);
    const selectedLabels = pieceLabels.slice(0, 20);
    const selectedSet = new Set(selectedLabels);

    // Draw bar canvas (contains barLabel + any tiny un-selected dust)
    const barCanvas = document.createElement('canvas');
    barCanvas.width = w;
    barCanvas.height = h;
    const barCtx = barCanvas.getContext('2d');
    if (!barCtx) return null;
    const barImg = barCtx.createImageData(w, h);
    for (let i = 0; i < total; i++) {
      const lbl = labels[i];
      if (lbl === barLabel || (lbl > 0 && !selectedSet.has(lbl))) {
        const p = i * 4;
        barImg.data[p] = data[p];
        barImg.data[p + 1] = data[p + 1];
        barImg.data[p + 2] = data[p + 2];
        barImg.data[p + 3] = data[p + 3];
      }
    }
    barCtx.putImageData(barImg, 0, 0);

    const barCx = (minX[barLabel] + maxX[barLabel]) / 2;
    const barCy = (minY[barLabel] + maxY[barLabel]) / 2;

    const pieces: PieceData[] = selectedLabels.map((lbl, idx) => {
      const px0 = Math.max(0, minX[lbl] - 2);
      const py0 = Math.max(0, minY[lbl] - 2);
      const px1 = Math.min(w - 1, maxX[lbl] + 2);
      const py1 = Math.min(h - 1, maxY[lbl] + 2);
      const pw = px1 - px0 + 1;
      const ph = py1 - py0 + 1;

      const pc = document.createElement('canvas');
      pc.width = pw;
      pc.height = ph;
      const pctx = pc.getContext('2d')!;
      const pImg = pctx.createImageData(pw, ph);

      for (let yy = 0; yy < ph; yy++) {
        for (let xx = 0; xx < pw; xx++) {
          const srcIdx = (py0 + yy) * w + (px0 + xx);
          if (labels[srcIdx] === lbl) {
            const sp = srcIdx * 4;
            const dp = (yy * pw + xx) * 4;
            pImg.data[dp] = data[sp];
            pImg.data[dp + 1] = data[sp + 1];
            pImg.data[dp + 2] = data[sp + 2];
            pImg.data[dp + 3] = data[sp + 3];
          }
        }
      }
      pctx.putImageData(pImg, 0, 0);

      const pieceCx = px0 + pw / 2;
      const pieceCy = py0 + ph / 2;
      const dxPx = barCx - pieceCx;
      const dyPx = barCy - pieceCy;
      const dist = Math.hypot(dxPx, dyPx);
      const maxDist = Math.hypot(w / 2, h / 2) || 1;

      const seed = (idx * 37 + lbl * 13) % 100;
      const sign = idx % 2 === 0 ? 1 : -1;

      return {
        id: lbl,
        dataUrl: pc.toDataURL('image/png'),
        leftPct: (px0 / w) * 100,
        topPct: (py0 / h) * 100,
        widthPct: (pw / w) * 100,
        heightPct: (ph / h) * 100,
        dxToCenterPct: (dxPx / pw) * 92,
        dyToCenterPct: (dyPx / ph) * 92,
        distNorm: Math.min(1, dist / maxDist),
        rotStart: sign * (24 + (seed % 30)),
        floatX: sign * (1.8 + (seed % 10) * 0.1),
        floatY: -(4 + (seed % 4)),
        floatRot: -sign * (1.8 + (seed % 15) * 0.1),
        floatDur: 2400 + (seed % 17) * 100,
        floatDelay: -(seed * 35),
      };
    });

    return {
      barDataUrl: barCanvas.toDataURL('image/png'),
      pieces,
    };
  } catch {
    // Graceful fallback if image host blocks CORS pixel reads
    return null;
  }
}

interface HeroBurstCanvasProps {
  flavour: Flavour;
  isActive: boolean;
  switchDir: number;
  switchNonce: number;
  pulseNonce: number;
}

export const HeroBurstCanvas: React.FC<HeroBurstCanvasProps> = ({
  flavour,
  isActive,
  switchDir,
  switchNonce,
  pulseNonce,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const pieceRefs = useRef<(HTMLImageElement | null)[]>([]);
  const [split, setSplit] = useState<SplitResult | null>(() => splitCache.get(flavour.id) ?? null);
  const [imgFailed, setImgFailed] = useState(false);

  // Split active flavour immediately, or pre-split inactive flavours after 1.3s
  useEffect(() => {
    if (splitCache.has(flavour.id)) {
      setSplit(splitCache.get(flavour.id)!);
      return;
    }

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let cancelled = false;
    const delay = isActive ? 0 : 1300 + flavour.id * 450;

    const timer = window.setTimeout(() => {
      const loader = new Image();
      loader.crossOrigin = 'anonymous';
      loader.referrerPolicy = 'no-referrer';
      loader.onload = () => {
        if (cancelled) return;
        const result = splitBurstImage(loader);
        if (result) {
          splitCache.set(flavour.id, result);
          setSplit(result);
        }
      };
      loader.src = flavour.burstUrl;
    }, delay);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [flavour.id, flavour.burstUrl, isActive]);

  // Burst entrance WAAPI animation on switch
  useEffect(() => {
    if (!isActive || !containerRef.current) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const el = containerRef.current;
    el.getAnimations().forEach((a) => a.cancel());
    const dir = switchDir || 1;
    el.animate(
      [
        {
          transform: `translateX(${dir * 9}%) rotate(${dir * 10}deg) scale(0.88)`,
          opacity: 0.4,
        },
        {
          transform: 'none',
          opacity: 1,
        },
      ],
      {
        duration: 495,
        easing: 'cubic-bezier(0.19, 0.75, 0.22, 1)',
      }
    );
  }, [isActive, switchNonce, switchDir]);

  // Pulse when clicking active flavour again
  useEffect(() => {
    if (!isActive || pulseNonce === 0 || !containerRef.current) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    containerRef.current.animate(
      [
        { transform: 'scale(1) rotate(0deg)' },
        { transform: 'scale(1.033) rotate(1.5deg)', offset: 0.45 },
        { transform: 'scale(1) rotate(0deg)' },
      ],
      { duration: 420, easing: 'cubic-bezier(0.19, 0.75, 0.22, 1)' }
    );
  }, [isActive, pulseNonce]);

  // Pieces burst-out + gentle rest float WAAPI animations
  useEffect(() => {
    if (!isActive || !split) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const anims: Animation[] = [];

    split.pieces.forEach((piece, k) => {
      const node = pieceRefs.current[k];
      if (!node) return;
      node.getAnimations().forEach((a) => a.cancel());

      const burstDelay = 70 + piece.distNorm * 190 + (k % 5) * 12;
      const pop = node.animate(
        [
          {
            transform: `translate(${piece.dxToCenterPct}%, ${piece.dyToCenterPct}%) scale(0.3) rotate(${piece.rotStart}deg)`,
            opacity: 0,
          },
          {
            opacity: 1,
            offset: 0.16,
          },
          {
            transform: 'none',
            opacity: 1,
          },
        ],
        {
          duration: 820,
          delay: burstDelay,
          easing: 'cubic-bezier(0.17, 0.89, 0.32, 1.2)',
          fill: 'backwards',
        }
      );
      anims.push(pop);

      pop.onfinish = () => {
        if (!node.isConnected) return;
        const fl = node.animate(
          [
            { transform: 'translate(0%, 0%) rotate(0deg)' },
            {
              transform: `translate(${piece.floatX}%, ${piece.floatY}%) rotate(${piece.floatRot}deg)`,
            },
          ],
          {
            duration: piece.floatDur,
            delay: piece.floatDelay,
            direction: 'alternate',
            iterations: Infinity,
            easing: 'ease-in-out',
          }
        );
        anims.push(fl);
      };
    });

    return () => {
      anims.forEach((a) => a.cancel());
    };
  }, [isActive, split, switchNonce]);

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 flex items-center justify-center transition-opacity duration-200 ${
        isActive ? 'visible opacity-100 pointer-events-auto' : 'invisible opacity-0 pointer-events-none'
      }`}
      aria-hidden={!isActive}
    >
      {/* Keep original img in DOM for alt & fallback */}
      {!imgFailed ? (
        <img
          src={flavour.burstUrl}
          alt={flavour.alt}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`w-full h-full object-contain select-none ${split ? 'sr-only' : 'block'}`}
          draggable={false}
        />
      ) : (
        <div className="w-3/4 aspect-square rounded-3xl bg-[#fff8f3]/50 border border-[#3a1e1e]/15 flex flex-col items-center justify-center p-6 text-center">
          <span className={`foil f${flavour.id} h-44 mb-3`} aria-hidden="true" />
          <span className="font-ruqaa text-2xl text-[#3a1e1e]">{flavour.name}</span>
        </div>
      )}

      {/* Split floating pieces layer UNDER the bar */}
      {split && !imgFailed && (
        <div className="relative w-full h-full pointer-events-none select-none">
          <div className="absolute inset-0 z-10">
            {split.pieces.map((piece, idx) => (
              <img
                key={piece.id}
                ref={(el) => {
                  pieceRefs.current[idx] = el;
                }}
                src={piece.dataUrl}
                alt=""
                aria-hidden="true"
                draggable={false}
                style={{
                  position: 'absolute',
                  left: `${piece.leftPct}%`,
                  top: `${piece.topPct}%`,
                  width: `${piece.widthPct}%`,
                  height: `${piece.heightPct}%`,
                }}
              />
            ))}
          </div>
          <img
            src={split.barDataUrl}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="absolute inset-0 z-20 w-full h-full object-contain"
          />
        </div>
      )}
    </div>
  );
};
