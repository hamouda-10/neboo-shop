import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BOX_SIZES,
  ExtraProduct,
  FLAVOURS,
  Flavour,
  formatEGP,
} from './data/catalog';
import { useShopState } from './state/useShopState';
import { HeroBurstCanvas } from './components/HeroBurstCanvas';
import { BestSellerSeal, BurstIcon, NavWave } from './components/SvgArt';
import { ShopCatalogSection } from './components/ShopCatalogSection';
import { DrawerSheet, ShopDrawer } from './components/ShopDrawer';
import {
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Menu,
  Minus,
  Package,
  Plus,
} from 'lucide-react';

interface ToastData {
  id: number;
  flavourId?: number;
  title: string;
  subtitle?: string;
  canUndo?: boolean;
}

const PACK_LEANS = [-11, -6, 3, 7, 12];

export default function App() {
  const store = useShopState();

  const [activeIdx, setActiveIdx] = useState(0);
  const [switchDir, setSwitchDir] = useState(1);
  const [switchNonce, setSwitchNonce] = useState(0);
  const [pulseNonce, setPulseNonce] = useState(0);
  const [burstRotDeg, setBurstRotDeg] = useState(0);
  const [qty, setQty] = useState(1);

  // Drawer stack state
  const [drawerStack, setDrawerStack] = useState<DrawerSheet[]>([]);
  const [drawerNavDir, setDrawerNavDir] = useState<'forward' | 'back'>('forward');
  const drawerOpen = drawerStack.length > 0;

  // Toast state
  const [toast, setToast] = useState<ToastData | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Refs for WAAPI micro-animations & flying pack
  const titleRef = useRef<HTMLDivElement>(null);
  const descRef = useRef<HTMLDivElement>(null);
  const boxPillRef = useRef<HTMLButtonElement>(null);
  const countBubbleRef = useRef<HTMLSpanElement>(null);
  const toolsRef = useRef<HTMLDivElement>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const activeFlavour = FLAVOURS[activeIdx];

  // Sync stage colour CSS var & <meta name="theme-color">
  useEffect(() => {
    document.documentElement.style.setProperty('--bg', activeFlavour.bg);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', activeFlavour.bg);
  }, [activeFlavour.bg]);

  const clearToastTimer = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  const dismissToast = useCallback(() => {
    clearToastTimer();
    setToast(null);
  }, [clearToastTimer]);

  const showToast = useCallback(
    (title: string, subtitle?: string, opts?: { flavourId?: number; canUndo?: boolean }) => {
      clearToastTimer();
      setToast({
        id: Date.now(),
        title,
        subtitle,
        flavourId: opts?.flavourId,
        canUndo: opts?.canUndo,
      });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 4800);
    },
    [clearToastTimer]
  );

  // Bump count bubble WAAPI
  const bumpCountBubble = useCallback((scalePeak = 1.36, duration = 385) => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !countBubbleRef.current) return;
    countBubbleRef.current.animate(
      [{ transform: 'scale(1)' }, { transform: `scale(${scalePeak})`, offset: 0.42 }, { transform: 'scale(1)' }],
      { duration, easing: 'cubic-bezier(0.19, 0.75, 0.22, 1)' }
    );
  }, []);

  // Flying foil pack WAAPI animation from trigger element to My Box button
  const launchFlyingPack = useCallback((flavourId: number, originRect?: DOMRect) => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const boxRect = boxPillRef.current?.getBoundingClientRect();
    const srcRect = originRect ?? toolsRef.current?.getBoundingClientRect();
    if (prefersReduced || !boxRect || !srcRect) return;

    const fromX = srcRect.left + srcRect.width * 0.5 - 18;
    const fromY = srcRect.top - 24;
    const toX = boxRect.left + boxRect.width * 0.5 - 18;
    const toY = boxRect.top + 4;

    const flyer = document.createElement('span');
    flyer.className = `foil f${flavourId}`;
    flyer.style.position = 'fixed';
    flyer.style.left = '0';
    flyer.style.top = '0';
    flyer.style.width = '38px';
    flyer.style.zIndex = '80';
    flyer.style.pointerEvents = 'none';
    flyer.style.filter = 'drop-shadow(0 12px 18px rgba(58, 30, 30, 0.28))';
    document.body.appendChild(flyer);

    const anim = flyer.animate(
      [
        {
          transform: `translate(${fromX}px, ${fromY}px) rotate(-14deg) scale(0.6)`,
          opacity: 0,
        },
        {
          transform: `translate(${fromX + 24}px, ${fromY - 42}px) rotate(-8deg) scale(1.17)`,
          opacity: 1,
          offset: 0.21,
        },
        {
          transform: `translate(${0.44 * fromX + 0.56 * toX}px, ${toY + 0.18 * (fromY - toY)}px) rotate(18deg) scale(0.86)`,
          opacity: 0.95,
          offset: 0.65,
        },
        {
          transform: `translate(${toX}px, ${toY}px) rotate(-18deg) scale(0.36)`,
          opacity: 0,
        },
      ],
      {
        duration: 635,
        easing: 'cubic-bezier(0.35, 0.26, 0.28, 1)',
      }
    );
    anim.onfinish = () => flyer.remove();
  }, []);

  // Switch active flavour
  const switchToFlavour = useCallback(
    (targetIdx: number, explicitDir?: number) => {
      const normalized = ((targetIdx % FLAVOURS.length) + FLAVOURS.length) % FLAVOURS.length;
      if (normalized === activeIdx) {
        setPulseNonce((n) => n + 1);
        return;
      }

      const dir =
        explicitDir ?? (normalized > activeIdx ? 1 : -1);
      setSwitchDir(dir);
      setActiveIdx(normalized);
      setSwitchNonce((n) => n + 1);
      setBurstRotDeg((r) => r + dir * 90);
      setQty(1);
      dismissToast();

      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!prefersReduced) {
        titleRef.current?.animate(
          [
            { opacity: 0, transform: 'translateY(10%) rotate(2deg)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 353, easing: 'cubic-bezier(0.19, 0.75, 0.22, 1)' }
        );
        descRef.current?.animate(
          [
            { opacity: 0.18, transform: 'translateY(7px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 382, easing: 'cubic-bezier(0.19, 0.75, 0.22, 1)' }
        );
      }
    },
    [activeIdx, dismissToast]
  );

  // Keyboard navigation (← / →) and Escape for toast
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && toast && !drawerOpen) {
        dismissToast();
        return;
      }
      if (drawerOpen) return;
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === 'ArrowLeft') {
        // In RTL, left arrow advances forward
        switchToFlavour(activeIdx + 1, 1);
      } else if (e.key === 'ArrowRight') {
        switchToFlavour(activeIdx - 1, -1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIdx, drawerOpen, toast, dismissToast, switchToFlavour]);

  // Drawer helpers
  const openDrawer = useCallback((sheet: DrawerSheet) => {
    dismissToast();
    setDrawerNavDir('forward');
    setDrawerStack([sheet]);
  }, [dismissToast]);

  const pushSheet = useCallback((sheet: DrawerSheet) => {
    setDrawerNavDir('forward');
    setDrawerStack((s) => [...s, sheet]);
  }, []);

  const popSheet = useCallback(() => {
    setDrawerNavDir('back');
    setDrawerStack((s) => (s.length > 1 ? s.slice(0, -1) : []));
  }, []);

  const replaceTopSheet = useCallback((sheet: DrawerSheet) => {
    setDrawerNavDir('forward');
    setDrawerStack((s) => (s.length > 0 ? [...s.slice(0, -1), sheet] : [sheet]));
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawerStack([]);
  }, []);

  // Add active hero bar or catalog bar to Nibbo! Box
  const handleAddBar = useCallback(
    (flavourId: number, amount: number, originRect?: DOMRect) => {
      const f = FLAVOURS[flavourId];
      if (!f || f.soldOut) return;

      const res = store.addBars(flavourId, amount);
      if (!res.ok) {
        openDrawer({ type: 'make-room', flavourId });
        return;
      }

      setQty(1);
      bumpCountBubble(1.36, 385);

      if (res.nowFull) {
        openDrawer({ type: 'box' });
      } else {
        launchFlyingPack(flavourId, originRect);
        const packedAfter = Math.min(18, store.packedCount + amount);
        const sizeAfter = res.grewTo ?? store.boxSize;
        showToast(
          `تمت إضافة ${amount} ${f.name}`,
          `تم تعبئة ${packedAfter} من ${sizeAfter} في الصندوق`,
          { flavourId, canUndo: true }
        );
      }
    },
    [store, openDrawer, bumpCountBubble, launchFlyingPack, showToast]
  );

  const handleAddExtra = useCallback(
    (product: ExtraProduct) => {
      store.addExtraProduct(product.id, 1);
      bumpCountBubble(1.32, 340);
      showToast(`أُضيف ${product.name}`, `${formatEGP(product.priceEgp)} · تمت الإضافة إلى سلتك`);
    },
    [store, bumpCountBubble, showToast]
  );

  // Would adding `qty` grow the current box size?
  const nextBoxSizeIfAdded = (() => {
    const needed = store.packedCount + qty;
    if (needed > store.boxSize && needed <= 18) {
      return BOX_SIZES.find((sz) => sz >= needed);
    }
    return undefined;
  })();

  const cannotFitMore = store.packedCount >= 18;

  // Swipe detection on hero stage
  const onStagePointerDown = (e: React.PointerEvent) => {
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const onStagePointerUp = (e: React.PointerEvent) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > Math.max(45, 1.65 * Math.abs(dy))) {
      if (dx < 0) switchToFlavour(activeIdx + 1, 1);
      else switchToFlavour(activeIdx - 1, -1);
    }
  };

  return (
    <div className="paper-grain min-h-screen flex flex-col">
      {/* ================================================================= */}
      {/* FULL-VIEWPORT HERO FLAVOUR SLIDER                                 */}
      {/* ================================================================= */}
      <section
        id="top-hero"
        data-flavour={activeIdx}
        onPointerDown={onStagePointerDown}
        onPointerUp={onStagePointerUp}
        className="hero-stage-surface relative min-h-[100svh] w-full flex flex-col justify-between overflow-hidden select-none"
      >
        {/* Top Bar (Strict 3-Zone Contract) */}
        <header className="relative z-30 w-full max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-16 h-20 sm:h-24 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top-hero"
            className="font-ruqaa text-4xl sm:text-5xl text-[#3a1e1e] nibbo-logo whitespace-nowrap shrink-0 leading-none"
          >
            نيبو!
          </a>

          {/* Zone 2: Clean Single-Line Nav Links (Desktop) */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center gap-8 lg:gap-11 text-[16px] font-bold text-[#3a1e1e]"
          >
            <button
              type="button"
              onClick={() => openDrawer({ type: 'flavours' })}
              className="relative py-1 whitespace-nowrap shrink-0 cursor-pointer flex flex-col items-center"
            >
              <span>النكهات</span>
              <NavWave className="w-16 h-2.5 text-[#3a1e1e] -mt-0.5" />
            </button>
            <a
              href="#shop-catalog"
              className="py-1 whitespace-nowrap shrink-0 hover:underline underline-offset-8 decoration-2"
            >
              المتجر
            </a>
            <button
              type="button"
              onClick={() => openDrawer({ type: 'story' })}
              className="py-1 whitespace-nowrap shrink-0 hover:underline underline-offset-8 decoration-2 cursor-pointer"
            >
              قصتنا
            </button>
            <button
              type="button"
              onClick={() => openDrawer({ type: 'delivery', standalone: true })}
              className="py-1 whitespace-nowrap shrink-0 hover:underline underline-offset-8 decoration-2 cursor-pointer"
            >
              التوصيل
            </button>
          </nav>

          {/* Zone 3: Primary CTA ("صندوقي") + Mobile Menu Trigger */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              ref={boxPillRef}
              type="button"
              onClick={() => openDrawer({ type: 'box' })}
              className="pressable inline-flex items-center gap-2.5 h-11 sm:h-13 px-4 sm:px-5 rounded-full bg-[#3a1e1e] text-[#fff8f3] font-bold text-sm sm:text-base whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#4e2929]"
            >
              <Package className="w-4 h-4 sm:w-5 sm:h-5" />
              <span>صندوقي</span>
              <span
                ref={countBubbleRef}
                className="min-w-7 h-7 px-1.5 rounded-full flex items-center justify-center text-xs sm:text-sm font-extrabold text-[#3a1e1e] tabular-nums transition-colors duration-500"
                style={{ backgroundColor: activeFlavour.bg }}
              >
                {store.totalItemsCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => openDrawer({ type: 'menu' })}
              aria-label="فتح القائمة"
              className="md:hidden pressable w-11 h-11 rounded-full border-2 border-[#3a1e1e] flex items-center justify-center text-[#3a1e1e] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Main Hero Interactive Stage */}
        <div className="relative flex-1 w-full max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-16 pb-8 flex flex-col justify-between">
          {/* Eyebrow Indicator */}
          <div className="relative z-20 flex items-center justify-center gap-3 text-xs sm:text-sm font-extrabold tracking-wide text-[#3a1e1e] pt-1">
            <BurstIcon className="w-4 h-4" rotationDeg={burstRotDeg} />
            <span>لوح بروتين</span>
            <span className="w-9 h-[2px] bg-[#3a1e1e]/70 rounded-full" aria-hidden="true" />
            <span className="tabular-nums">
              0{activeIdx + 1} / 0{FLAVOURS.length}
            </span>
          </div>

          {/* Center Composition: Giant Staggered Ruq'ah Flavour Name + Snapped Burst + Seal */}
          <div className="relative flex-1 min-h-[340px] sm:min-h-[430px] lg:min-h-[460px] flex items-center justify-center my-2">
            {/* Giant Two-Line Staggered Ruq'ah Display Title BEHIND the bar */}
            <div
              ref={titleRef}
              className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-center"
            >
              <h1 className="sr-only">{activeFlavour.name} — لوح بروتين نيبو</h1>
              <div
                aria-hidden="true"
                className="font-ruqaa font-bold text-[#3a1e1e] leading-[0.98] text-[clamp(4.2rem,14.5vw,10.5rem)] self-start pr-1 sm:pr-4 lg:pr-8 -translate-y-4 sm:-translate-y-6"
              >
                {activeFlavour.line1}
              </div>
              <div
                aria-hidden="true"
                className="font-ruqaa font-bold text-[#3a1e1e] leading-[0.98] text-[clamp(4.2rem,14.5vw,10.5rem)] self-end pl-1 sm:pl-4 lg:pl-8 translate-y-2 sm:translate-y-4"
              >
                {activeFlavour.line2}
              </div>
            </div>

            {/* Best Seller 18-point star seal (Flavour 0 only) */}
            {activeIdx === 0 && (
              <div className="absolute z-30 top-2 left-2 sm:top-4 sm:left-8 lg:top-2 lg:left-14 w-20 sm:w-28 lg:w-32 rotate-[9deg] pointer-events-none">
                <BestSellerSeal className="w-full h-auto drop-shadow-md" />
              </div>
            )}

            {/* Central Snapped Product Burst (in front of title) */}
            <div className="relative z-20 w-[min(80vw,330px)] sm:w-[min(62vw,440px)] lg:w-[min(39vw,510px)] aspect-square flex items-center justify-center">
              {/* Soft multiply shadow ellipse */}
              <div
                className="burst-shadow absolute -bottom-[7%] w-[70%] h-[18%] rounded-full pointer-events-none"
                aria-hidden="true"
              />
              {FLAVOURS.map((flv) => (
                <HeroBurstCanvas
                  key={flv.id}
                  flavour={flv}
                  isActive={flv.id === activeIdx}
                  switchDir={switchDir}
                  switchNonce={switchNonce}
                  pulseNonce={pulseNonce}
                />
              ))}
            </div>
          </div>

          {/* Bottom Row: Buy Block (Right in RTL) + Pack Lineup (Left in RTL) */}
          <div className="relative z-30 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-end pt-2">
            {/* Buy Block */}
            <div className="lg:col-span-5 space-y-4 max-w-[460px] mx-auto lg:mx-0 w-full">
              <div ref={descRef} className="space-y-2 text-center lg:text-right">
                <p className="text-sm sm:text-base font-medium leading-relaxed text-[#3a1e1e]/90">
                  {activeFlavour.description}
                </p>
                <div className="flex items-center justify-center lg:justify-start gap-4 text-sm">
                  <button
                    type="button"
                    onClick={() => openDrawer({ type: 'ingredients', flavourId: activeFlavour.id })}
                    className="group inline-flex items-center gap-1.5 font-bold text-[#3a1e1e] underline underline-offset-4 cursor-pointer"
                  >
                    <span>المكونات ومسببات الحساسية</span>
                    <Plus className="w-4 h-4 transition-transform duration-200 group-hover:rotate-90" />
                  </button>
                  <span className="text-xs font-bold text-[#3a1e1e]/60 tabular-nums">
                    {activeFlavour.weight} · {activeFlavour.calories} سعرة
                  </span>
                </div>
              </div>

              {/* Order Tools */}
              <div ref={toolsRef} className="flex items-center gap-3">
                {activeFlavour.soldOut ? (
                  <>
                    <div className="px-4 h-13 rounded-full border-2 border-[#3a1e1e]/30 flex items-center justify-center text-sm font-extrabold text-[#3a1e1e] whitespace-nowrap">
                      ✱ نفذت الكمية
                    </div>
                    <button
                      type="button"
                      onClick={() => switchToFlavour(activeFlavour.alternativeId ?? 1)}
                      className="pressable flex-1 h-13 px-5 rounded-full bg-[#3a1e1e] text-[#fff8f3] font-bold text-sm sm:text-base hover:bg-[#4e2929] cursor-pointer whitespace-nowrap"
                    >
                      جرّب لوز محمص ←
                    </button>
                  </>
                ) : cannotFitMore ? (
                  <button
                    type="button"
                    onClick={() => openDrawer({ type: 'make-room', flavourId: activeFlavour.id })}
                    className="pressable w-full h-13 px-6 rounded-full bg-[#3a1e1e] text-[#fff8f3] font-bold text-sm sm:text-base hover:bg-[#4e2929] cursor-pointer"
                  >
                    الصندوق ممتلئ (18 لوح) · استبدل لوحاً ←
                  </button>
                ) : (
                  <>
                    {/* Quantity Stepper Pill */}
                    <div className="w-[34%] h-13 rounded-full border-2 border-[#3a1e1e] flex items-center justify-between px-2 shrink-0">
                      <button
                        type="button"
                        disabled={qty <= 1}
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        aria-label="تقليل الكمية"
                        className="w-9 h-9 rounded-full flex items-center justify-center disabled:opacity-30 transition-transform hover:scale-125 cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="font-extrabold text-base tabular-nums">{qty}</span>
                      <button
                        type="button"
                        disabled={store.packedCount + qty >= 18}
                        onClick={() => setQty((q) => Math.min(18 - store.packedCount, q + 1))}
                        aria-label="زيادة الكمية"
                        className="w-9 h-9 rounded-full flex items-center justify-center disabled:opacity-30 transition-transform hover:scale-125 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Add to Box Dark Pill */}
                    <button
                      type="button"
                      onClick={(e) =>
                        handleAddBar(activeFlavour.id, qty, e.currentTarget.getBoundingClientRect())
                      }
                      className="pressable flex-1 h-13 px-5 rounded-full bg-[#3a1e1e] text-[#fff8f3] font-bold text-sm sm:text-base flex items-center justify-center gap-3 hover:bg-[#4e2929] cursor-pointer whitespace-nowrap"
                    >
                      <span>أضف للصندوق</span>
                      <span className="h-5 w-[1.5px] bg-[#fff8f3]/30" aria-hidden="true" />
                      <span className="tabular-nums">{formatEGP(activeFlavour.priceEgp * qty)}</span>
                    </button>
                  </>
                )}
              </div>

              {nextBoxSizeIfAdded && !activeFlavour.soldOut && !cannotFitMore && (
                <p className="text-xs font-bold text-[#3a1e1e]/75 text-center lg:text-right">
                  هذه الإضافة سترقّي تشكيلتك تلقائياً إلى صندوق {nextBoxSizeIfAdded} لوحاً.
                </p>
              )}
            </div>

            {/* Pack Lineup (5 Foil Packs + Prev/Next Round Arrows) */}
            <div className="lg:col-span-7 flex items-end justify-center lg:justify-end gap-2 sm:gap-4">
              {/* Previous Button (Right arrow in RTL = previous) */}
              <button
                type="button"
                onClick={() => switchToFlavour(activeIdx - 1, -1)}
                aria-label="النكهة السابقة"
                className="pressable mb-5 w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 border-[#3a1e1e] flex items-center justify-center text-[#3a1e1e] hover:bg-[#3a1e1e] hover:text-[#fff8f3] shrink-0 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              {/* 5 Foil Packs */}
              <div className="flex items-end justify-center gap-2 sm:gap-3.5 pt-8 pb-2">
                {FLAVOURS.map((flv, idx) => {
                  const isSelected = idx === activeIdx;
                  const countInBox = store.boxCounts[flv.id] || 0;
                  return (
                    <button
                      key={flv.id}
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={`${flv.name}${flv.soldOut ? ' — نفذت الكمية' : ''}`}
                      onClick={() => switchToFlavour(idx)}
                      className="pack-btn w-[56px] sm:w-[74px] lg:w-[86px] h-[116px] sm:h-[146px] lg:h-[168px]"
                      style={{ ['--lean' as string]: `${PACK_LEANS[idx]}deg` }}
                    >
                      {/* Hover Tooltip */}
                      <span
                        className={`pack-tooltip absolute -top-3 whitespace-nowrap px-3 py-1 rounded-full bg-[#3a1e1e] text-[#fff8f3] text-xs font-bold shadow-md z-30 ${
                          idx === 0 ? 'right-0' : idx === 4 ? 'left-0' : 'left-1/2 -translate-x-1/2'
                        }`}
                      >
                        {flv.name}
                        {flv.soldOut ? ' · نفذت' : ''}
                      </span>

                      <div className="pack-inner relative flex items-center justify-center">
                        <span
                          className={`foil f${flv.id} h-[88px] sm:h-[112px] lg:h-[130px] ${
                            flv.soldOut ? 'opacity-70 grayscale-[20%]' : ''
                          }`}
                          aria-hidden="true"
                        />
                        {countInBox > 0 && (
                          <span className="absolute -top-1.5 -left-1.5 min-w-5 h-5 px-1 rounded-full bg-[#3a1e1e] text-[#fff8f3] text-[11px] font-extrabold flex items-center justify-center tabular-nums shadow">
                            {countInBox}
                          </span>
                        )}
                      </div>

                      {/* Curved underline on active pack */}
                      <div className="h-3.5 w-full flex items-center justify-center">
                        {isSelected && <div className="pack-curve" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Next Button (Left arrow in RTL = next) */}
              <button
                type="button"
                onClick={() => switchToFlavour(activeIdx + 1, 1)}
                aria-label="النكهة التالية"
                className="pressable mb-5 w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 border-[#3a1e1e] flex items-center justify-center text-[#3a1e1e] hover:bg-[#3a1e1e] hover:text-[#fff8f3] shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Subtle Scroll Down Prompt to Full Storefront */}
          <div className="relative z-20 flex justify-center pt-4">
            <a
              href="#shop-catalog"
              className="inline-flex items-center gap-2 text-xs font-bold text-[#3a1e1e]/75 hover:text-[#3a1e1e] transition-colors py-1"
            >
              <span>تصفح باقي منتجات المتجر (كوكيز، كرات بروتين، جرانولا ومشروبات)</span>
              <ArrowDown className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* FULL ARABIC EGP PROTEIN SNACK STOREFRONT + STORY + FOOTER         */}
      {/* ================================================================= */}
      <ShopCatalogSection
        boxCounts={store.boxCounts}
        extraCart={store.state.extraCart}
        onAddBar={(flavourId, e) =>
          handleAddBar(flavourId, 1, e.currentTarget.getBoundingClientRect())
        }
        onAddExtra={handleAddExtra}
        onInspectFlavour={(f: Flavour) => openDrawer({ type: 'ingredients', flavourId: f.id })}
        onInspectExtra={(p: ExtraProduct) => openDrawer({ type: 'extra-detail', productId: p.id })}
        onOpenBox={() => openDrawer({ type: 'box' })}
        onSelectHeroFlavour={(flavourId) => switchToFlavour(flavourId)}
      />

      {/* ================================================================= */}
      {/* FLOATING TOAST NOTIFICATION                                       */}
      {/* ================================================================= */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          onPointerEnter={clearToastTimer}
          onPointerLeave={() => {
            clearToastTimer();
            toastTimerRef.current = window.setTimeout(() => setToast(null), 2100);
          }}
          className="fixed z-40 top-20 sm:top-24 left-4 sm:left-8 max-w-[calc(100vw-2rem)] sm:max-w-md bg-[#fff8f3] text-[#3a1e1e] border border-[#3a1e1e]/15 rounded-[20px] shadow-[0_18px_40px_rgba(58,30,30,0.18)] p-3.5 sm:p-4 flex items-center gap-3.5"
        >
          {toast.flavourId !== undefined ? (
            <span className={`foil f${toast.flavourId} h-12`} aria-hidden="true" />
          ) : (
            <div className="w-10 h-10 rounded-full bg-[#f7bdcb]/55 flex items-center justify-center shrink-0">
              <Package className="w-5 h-5 text-[#3a1e1e]" />
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="font-bold text-sm truncate">{toast.title}</div>
            {toast.subtitle && (
              <div className="text-xs text-[#3a1e1e]/65 truncate mt-0.5">{toast.subtitle}</div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {toast.canUndo && store.undoStack.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  store.undoBox();
                  bumpCountBubble(1.32, 280);
                  dismissToast();
                }}
                className="text-xs font-bold text-[#d55575] hover:underline px-1.5 py-1 cursor-pointer"
              >
                تراجع
              </button>
            )}
            <button
              type="button"
              onClick={() => openDrawer({ type: 'box' })}
              className="pressable px-3.5 py-2 rounded-full bg-[#3a1e1e] text-[#fff8f3] text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              عرض السلة
            </button>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SLIDE-OVER SHOP & CHECKOUT DRAWER                                 */}
      {/* ================================================================= */}
      <ShopDrawer
        open={drawerOpen}
        stack={drawerStack}
        navDir={drawerNavDir}
        store={store}
        activeFlavourId={activeIdx}
        onClose={closeDrawer}
        onPush={pushSheet}
        onPop={popSheet}
        onReplaceTop={replaceTopSheet}
        onSelectHeroFlavour={(id) => switchToFlavour(id)}
        onToast={(title, subtitle) => showToast(title, subtitle)}
      />
    </div>
  );
}
