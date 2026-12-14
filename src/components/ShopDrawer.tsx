import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BOX_SIZES,
  BoxSize,
  DELIVERY_WINDOWS,
  EGYPT_GOVERNORATES,
  EGYPT_STOPS,
  EXTRA_PRODUCTS,
  ExtraProduct,
  FLAVOURS,
  Flavour,
  FREE_SHIPPING_THRESHOLD_EGP,
  PAYMENT_METHODS,
  formatEGP,
  getDeliveryDays,
} from '../data/catalog';
import { ShopStore } from '../state/useShopState';
import { ConfirmationStamp, GiftCoverSvg } from './SvgArt';
import {
  ArrowRight,
  Banknote,
  Building2,
  CalendarClock,
  Check,
  ChevronLeft,
  Copy,
  CreditCard,
  Gift,
  Heart,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Shuffle,
  Smartphone,
  Sparkles,
  Tag,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';

export type DrawerSheet =
  | { type: 'menu' }
  | { type: 'flavours' }
  | { type: 'story' }
  | { type: 'ingredients'; flavourId: number }
  | { type: 'extra-detail'; productId: string }
  | { type: 'box-ingredients' }
  | { type: 'box' }
  | { type: 'pick-slot'; slotIndex: number }
  | { type: 'make-room'; flavourId: number }
  | { type: 'shrink'; targetSize: BoxSize }
  | { type: 'delivery'; standalone?: boolean }
  | { type: 'gift-note' }
  | { type: 'payment' }
  | { type: 'review' }
  | { type: 'complete'; orderCode: string };

interface ShopDrawerProps {
  open: boolean;
  stack: DrawerSheet[];
  navDir: 'forward' | 'back';
  store: ShopStore;
  activeFlavourId: number;
  onClose: () => void;
  onPush: (sheet: DrawerSheet) => void;
  onPop: () => void;
  onReplaceTop: (sheet: DrawerSheet) => void;
  onSelectHeroFlavour: (flavourId: number) => void;
  onToast: (title: string, subtitle?: string) => void;
}

const SLOT_ANGLES = [-5, 3, -2, 4, -4, 2, 3, -4, 2, -3, 5, -2, -3, 4, -5, 2, -2, 3];

export const ShopDrawer: React.FC<ShopDrawerProps> = ({
  open,
  stack,
  navDir,
  store,
  activeFlavourId,
  onClose,
  onPush,
  onPop,
  onReplaceTop,
  onSelectHeroFlavour,
  onToast,
}) => {
  const paneRef = useRef<HTMLDivElement>(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [coverFading, setCoverFading] = useState(false);
  const [copiedIpa, setCopiedIpa] = useState(false);
  const [promoInput, setPromoInput] = useState(store.state.promoCode);
  const [promoFeedback, setPromoFeedback] = useState<string | null>(null);

  const current = stack[stack.length - 1];
  const deliveryDays = useMemo(() => getDeliveryDays(store.nowTick), [store.nowTick]);

  // Escape goes back or closes drawer
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (stack.length > 1) onPop();
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, stack.length, onPop, onClose]);

  // Lock body scroll when drawer open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Reset pane scroll on sheet change
  useEffect(() => {
    if (paneRef.current) {
      paneRef.current.scrollTop = 0;
    }
  }, [current?.type, stack.length]);

  if (!open || !current) return null;

  // Checkout progress step label
  const stepMap: Partial<Record<DrawerSheet['type'], string>> = {
    box: '01 / 05',
    delivery: '02 / 05',
    'gift-note': '03 / 05',
    payment: '04 / 05',
    review: '05 / 05',
  };
  const stepLabel =
    current.type === 'delivery' && current.standalone ? undefined : stepMap[current.type];

  const sheetTitle = (() => {
    switch (current.type) {
      case 'menu':
        return 'القائمة';
      case 'flavours':
        return 'النكهات';
      case 'story':
        return 'قصتنا';
      case 'ingredients':
        return 'المكونات';
      case 'extra-detail':
        return 'تفاصيل المنتج';
      case 'box-ingredients':
        return 'مكونات السلة';
      case 'box':
        return 'صندوقي وسلتي';
      case 'pick-slot':
        return store.state.slots[current.slotIndex] === null ? 'اختر لوحاً' : 'استبدل اللوح';
      case 'make-room':
        return 'أفسح مكاناً';
      case 'shrink':
        return 'تصغير الصندوق';
      case 'delivery':
        return 'التوصيل';
      case 'gift-note':
        return 'بطاقة الإهداء';
      case 'payment':
        return 'طريقة الدفع';
      case 'review':
        return 'مراجعة الطلب';
      case 'complete':
        return 'معاينتك جاهزة';
    }
  })();

  const handleSizeClick = (sz: BoxSize) => {
    if (sz === store.boxSize) return;
    if (sz < store.packedCount) {
      onPush({ type: 'shrink', targetSize: sz });
    } else {
      store.resizeBox(sz);
    }
  };

  const handleApplyPromo = () => {
    const cleaned = promoInput.trim().toUpperCase();
    if (!cleaned) {
      store.setPromoCode('');
      setPromoFeedback(null);
      return;
    }
    if (cleaned === 'NIBBO10') {
      store.setPromoCode('NIBBO10');
      setPromoFeedback('تم تفعيل خصم 10% بنجاح!');
    } else {
      store.setPromoCode('');
      setPromoFeedback('كود غير صحيح — جرّب NIBBO10 لخصم 10%');
    }
  };

  // Auto-fit font size for handwritten gift message
  const noteLen = store.state.noteText.length;
  const noteFontSize = noteLen > 90 ? 14 : noteLen > 60 ? 16 : noteLen > 30 ? 19 : 22;

  const extraEntries = Object.entries(store.state.extraCart)
    .map(([id, qty]) => ({
      product: EXTRA_PRODUCTS.find((p) => p.id === id)!,
      qty,
    }))
    .filter((x) => Boolean(x.product) && x.qty > 0);

  const selectedDayObj = deliveryDays[store.state.deliveryDay] ?? deliveryDays[0];
  const amountToFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD_EGP - store.discountedMerchandiseEgp
  );

  // Reusable Pink Carton Tray renderer
  const renderCarton = (interactive: boolean, compact = false) => {
    const rows = store.boxSize / 6;
    return (
      <div className="rounded-[24px] bg-[#f7bdcb] border border-[#3a1e1e]/12 overflow-hidden shadow-[inset_0_2px_0_rgba(255,255,255,0.45)]">
        <div className={compact ? 'px-3 pt-4 pb-2' : 'px-4 pt-5 pb-3'}>
          <div className="grid grid-cols-6 gap-x-1.5 gap-y-2 items-end">
            {store.state.slots.map((flavourId, idx) => {
              const rowIdx = Math.floor(idx / 6);
              const isNew = store.newSlotIndices.includes(idx);
              const angle = SLOT_ANGLES[idx % SLOT_ANGLES.length];
              const overlapClass = rows > 1 && rowIdx > 0 ? '-mt-4' : '';

              if (flavourId === null) {
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={!interactive}
                    onClick={() => interactive && onPush({ type: 'pick-slot', slotIndex: idx })}
                    aria-label={`خانة فارغة ${idx + 1} — اضغط لإضافة لوح`}
                    className={`${overlapClass} aspect-[720/1550] rounded-xl border-2 border-dashed border-[#3a1e1e]/25 bg-[#fff8f3]/35 flex items-center justify-center text-[#3a1e1e]/55 ${
                      interactive
                        ? 'hover:border-[#3a1e1e] hover:bg-[#fff8f3]/70 hover:text-[#3a1e1e] cursor-pointer transition-colors'
                        : 'cursor-default'
                    }`}
                  >
                    {interactive && <Plus className="w-4 h-4" />}
                  </button>
                );
              }

              const flv = FLAVOURS[flavourId];
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!interactive}
                  onClick={() => interactive && onPush({ type: 'pick-slot', slotIndex: idx })}
                  title={interactive ? `${flv.name} — اضغط للتبديل` : flv.name}
                  aria-label={`${flv.name} في الخانة ${idx + 1}`}
                  className={`${overlapClass} relative flex items-end justify-center pt-1 ${
                    interactive ? 'cursor-pointer hover:-translate-y-1 transition-transform' : 'cursor-default'
                  }`}
                >
                  <span
                    className={`foil f${flavourId} w-full ${isNew ? 'animate-pack-in' : ''}`}
                    style={{
                      transform: `rotate(${angle}deg)`,
                      animationDelay: isNew ? `${(idx % 6) * 38}ms` : undefined,
                    }}
                  />
                </button>
              );
            })}
          </div>
        </div>
        <div className="bg-[#3a1e1e] text-[#fff8f3] py-2 px-3 text-center text-[11px] font-bold tracking-wide">
          ✱ يُحفظ بارداً · نيبو! · لوح بروتين ✱
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={sheetTitle}
    >
      {/* Backdrop */}
      <div className="fixed inset-0 drawer-backdrop" onClick={onClose} aria-hidden="true" />

      {/* Drawer Panel (anchored on left edge in RTL via justify-end) */}
      <div className="relative z-10 w-full sm:w-[clamp(478px,42vw,566px)] h-full drawer-panel flex flex-col text-[#3a1e1e] shadow-2xl border-r border-[#3a1e1e]/10">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 sm:px-7 py-4 border-b border-[#3a1e1e]/10 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {stack.length > 1 && (
              <button
                type="button"
                onClick={onPop}
                aria-label="رجوع"
                className="pressable w-10 h-10 rounded-full border-2 border-[#3a1e1e] flex items-center justify-center hover:bg-[#3a1e1e] hover:text-[#fff8f3] shrink-0 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-ruqaa text-3xl sm:text-4xl leading-none truncate">{sheetTitle}</h2>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {stepLabel && (
              <span className="text-xs font-extrabold tracking-widest text-[#3a1e1e]/55 tabular-nums">
                {stepLabel}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="pressable w-10 h-10 rounded-full border-2 border-[#3a1e1e] flex items-center justify-center hover:bg-[#3a1e1e] hover:text-[#fff8f3] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Sheet Content */}
        <div
          ref={paneRef}
          key={`${current.type}-${stack.length}`}
          className={`flex-1 overflow-y-auto px-5 sm:px-7 py-6 ${
            navDir === 'forward' ? 'sheet-forward' : 'sheet-back'
          }`}
        >
          {/* MENU SHEET (Mobile) */}
          {current.type === 'menu' && (
            <div className="space-y-3">
              {[
                {
                  label: 'النكهات الخمس',
                  sub: 'استعرض ألواح البروتين',
                  action: () => onPush({ type: 'flavours' }),
                },
                {
                  label: 'المتجر الكامل',
                  sub: 'كوكيز، كرات بروتين، ويفر، جرانولا ومشروبات',
                  action: () => {
                    onClose();
                    document.getElementById('shop-catalog')?.scrollIntoView({ behavior: 'smooth' });
                  },
                },
                {
                  label: 'قصتنا',
                  sub: 'آدم وريمي وحكاية مطبخ نيبو!',
                  action: () => onPush({ type: 'story' }),
                },
                {
                  label: 'التوصيل',
                  sub: 'المواعيد والمحافظات المصرية',
                  action: () => onPush({ type: 'delivery', standalone: true }),
                },
                {
                  label: `صندوقي وسلتي (${store.totalItemsCount})`,
                  sub: formatEGP(store.merchandiseSubtotalEgp),
                  action: () => onReplaceTop({ type: 'box' }),
                },
              ].map((row, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={row.action}
                  className="pressable w-full flex items-center justify-between p-5 rounded-2xl bg-white border border-[#3a1e1e]/10 hover:border-[#3a1e1e] text-right cursor-pointer"
                >
                  <div>
                    <div className="font-ruqaa text-3xl text-[#3a1e1e]">{row.label}</div>
                    <div className="text-xs text-[#3a1e1e]/60 mt-1">{row.sub}</div>
                  </div>
                  <ChevronLeft className="w-5 h-5 text-[#3a1e1e]/50" />
                </button>
              ))}
            </div>
          )}

          {/* FLAVOURS SHEET */}
          {current.type === 'flavours' && (
            <div>
              <p className="font-ruqaa text-2xl text-[#3a1e1e] mb-5">
                فاكهة حقيقية. قلب مقرمش. وقطمة لا تُنسى.
              </p>
              <div className="space-y-2.5">
                {FLAVOURS.map((f) => {
                  const isCurrent = f.id === activeFlavourId;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        onSelectHeroFlavour(f.id);
                        onClose();
                      }}
                      className={`pressable w-full flex items-center gap-4 p-3.5 rounded-2xl border text-right cursor-pointer ${
                        isCurrent
                          ? 'bg-white border-[#3a1e1e]'
                          : 'bg-white/70 border-[#3a1e1e]/10 hover:border-[#3a1e1e]/40'
                      }`}
                    >
                      <span className={`foil f${f.id} h-16`} aria-hidden="true" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-ruqaa text-2xl text-[#3a1e1e]">{f.name}</span>
                          {f.soldOut && (
                            <span className="text-xs font-bold text-[#d55575]">· نفذت الكمية</span>
                          )}
                        </div>
                        <div className="text-xs text-[#3a1e1e]/65 mt-0.5">{f.coat}</div>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="text-sm font-extrabold tabular-nums">{formatEGP(f.priceEgp)}</span>
                        {isCurrent && (
                          <span className="w-6 h-6 rounded-full bg-[#3a1e1e] text-[#fff8f3] flex items-center justify-center">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="mt-5 text-xs text-[#3a1e1e]/65 text-center">
                وزن كل لوح 45 جم · يمكنك تكوين صندوق من 6 أو 12 أو 18 لوحاً.
              </p>
            </div>
          )}

          {/* OUR STORY SHEET */}
          {current.type === 'story' && (
            <div className="space-y-6">
              <div className="story-rays rounded-3xl p-7 text-center overflow-hidden">
                <span className="font-ruqaa text-5xl text-[#fff8f3] block nibbo-logo mb-4">
                  نيبو!
                </span>
                <div className="flex items-end justify-center gap-2">
                  <span className="foil f1 h-32 -rotate-12 translate-y-2" aria-hidden="true" />
                  <span className="foil f0 h-36 -translate-y-1 z-10" aria-hidden="true" />
                  <span className="foil f2 h-32 rotate-12 translate-y-2" aria-hidden="true" />
                </div>
              </div>
              <h3 className="font-ruqaa text-3xl text-[#3a1e1e]">شريكان.. وفرن واحد.</h3>
              <div className="space-y-3 text-sm leading-relaxed text-[#3a1e1e]/80">
                <p>
                  بدأ آدم وريمي تجربة كبس ألواح البروتين يدوياً باستخدام فاكهة طبيعية مجففة بالتبريد، مكسرات محمصة ببطء، وتغطيات غنية بالشوكولاتة والزبادي بدون طعم البودرة المعتاد.
                </p>
                <p>
                  كل لوح في نيبو! يُصنع بدفعات صغيرة ليعطيك صوت القرمشة الحقيقية مع 18 إلى 20 جرام بروتين صافي.
                </p>
                <p>
                  واليوم نقدم لك تشكيلة متكاملة من الكوكيز وكرات الطاقة والجرانولا ومشروبات البروتين بالأسعار المصرية مع توصيل مبرّد لباب بيتك.
                </p>
              </div>
              <div className="font-ruqaa text-3xl text-[#d55575]">آدم وريمي</div>
            </div>
          )}

          {/* SINGLE FLAVOUR INGREDIENTS SHEET */}
          {current.type === 'ingredients' && (() => {
            const f: Flavour = FLAVOURS[current.flavourId] ?? FLAVOURS[0];
            const alt = f.alternativeId !== undefined ? FLAVOURS[f.alternativeId] : null;
            return (
              <div className="space-y-5">
                <div className="flex items-center gap-4 p-4 rounded-2xl bg-white border border-[#3a1e1e]/10">
                  <span className={`foil f${f.id} h-24`} aria-hidden="true" />
                  <div>
                    <h3 className="font-ruqaa text-3xl text-[#3a1e1e]">{f.name}</h3>
                    <p className="text-sm text-[#3a1e1e]/70 mt-0.5">{f.coat}</p>
                    <p className="text-xs font-bold text-[#3a1e1e]/60 mt-2 tabular-nums">
                      {f.weight} · {f.proteinGrams} جم بروتين · {f.calories} سعرة حرارية · {formatEGP(f.priceEgp)}
                    </p>
                  </div>
                </div>

                {f.soldOut && alt && (
                  <div className="p-4 rounded-2xl bg-[#f7bdcb]/40 border border-[#d55575]/30 space-y-2.5">
                    <p className="text-sm font-bold text-[#3a1e1e]">
                      هذه النكهة غير متوفرة حالياً — نرشح لك بديلاً مشابهاً في القرمشة:
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectHeroFlavour(alt.id);
                        onClose();
                      }}
                      className="pressable inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#3a1e1e] text-[#fff8f3] text-xs font-bold cursor-pointer"
                    >
                      <span>جرّب {alt.name} ←</span>
                    </button>
                  </div>
                )}

                <div className="space-y-2">
                  <h4 className="text-xs font-extrabold text-[#3a1e1e]/55">المكونات الطبيعية</h4>
                  <p className="text-sm leading-relaxed text-[#3a1e1e]/85">{f.ingredients}</p>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-[#3a1e1e]/10 space-y-1.5 text-sm">
                  <p>
                    <strong className="text-[#3a1e1e]">يحتوي على:</strong>{' '}
                    <span className="text-[#3a1e1e]/80">{f.contains}.</span>
                  </p>
                  <p>
                    <strong className="text-[#3a1e1e]">قد يحتوي على آثار من:</strong>{' '}
                    <span className="text-[#3a1e1e]/80">{f.mayContain}.</span>
                  </p>
                </div>
              </div>
            );
          })()}

          {/* EXTRA PRODUCT DETAIL SHEET */}
          {current.type === 'extra-detail' && (() => {
            const p: ExtraProduct | undefined = EXTRA_PRODUCTS.find((x) => x.id === current.productId);
            if (!p) return null;
            return (
              <div className="space-y-5">
                <div
                  className="aspect-[4/3] rounded-2xl overflow-hidden flex items-center justify-center"
                  style={{ backgroundColor: p.bgTint }}
                >
                  {p.isBundleFoil ? (
                    <div className="flex items-center justify-center gap-1 px-4">
                      {[0, 1, 2, 3, 4].map((idx) => (
                        <span key={idx} className={`foil f${idx} h-40`} aria-hidden="true" />
                      ))}
                    </div>
                  ) : (
                    <img
                      src={p.image}
                      alt={p.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                <div>
                  <div className="text-xs font-bold text-[#d55575] mb-1">
                    {p.categoryLabel} · {p.weight}
                  </div>
                  <h3 className="font-ruqaa text-3xl text-[#3a1e1e]">{p.name}</h3>
                  <div className="mt-2 flex items-baseline gap-2.5">
                    <span className="text-2xl font-extrabold tabular-nums">{formatEGP(p.priceEgp)}</span>
                    {p.compareAtEgp && (
                      <span className="text-sm text-[#3a1e1e]/45 line-through tabular-nums">
                        {formatEGP(p.compareAtEgp)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="p-3 rounded-xl bg-white border border-[#3a1e1e]/10">
                    <div className="text-xs text-[#3a1e1e]/55">البروتين</div>
                    <div className="font-extrabold text-base tabular-nums mt-0.5">{p.proteinGrams} جم</div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-[#3a1e1e]/10">
                    <div className="text-xs text-[#3a1e1e]/55">السعرات</div>
                    <div className="font-extrabold text-base tabular-nums mt-0.5">{p.calories} سعرة</div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-[#3a1e1e]/10">
                    <div className="text-xs text-[#3a1e1e]/55">الوزن</div>
                    <div className="font-extrabold text-base mt-0.5">{p.weight}</div>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-[#3a1e1e]/80">{p.description}</p>

                <div className="space-y-1.5">
                  <h4 className="text-xs font-extrabold text-[#3a1e1e]/55">المكونات</h4>
                  <p className="text-sm leading-relaxed text-[#3a1e1e]/80">{p.ingredients}</p>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-[#3a1e1e]/10 text-sm space-y-1">
                  <p>
                    <strong>يحتوي على:</strong> {p.contains}.
                  </p>
                  <p>
                    <strong>قد يحتوي على:</strong> {p.mayContain}.
                  </p>
                </div>
              </div>
            );
          })()}

          {/* BOX INGREDIENTS SHEET */}
          {current.type === 'box-ingredients' && (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-[#f7bdcb]/35 border border-[#3a1e1e]/10 text-sm space-y-1">
                <div className="font-bold text-[#3a1e1e]">ملخص مسببات الحساسية في طلبك</div>
                <p className="text-[#3a1e1e]/80">
                  تحتوي الأصناف المختارة على: الحليب، الصويا، وقد تشمل الشوفان، اللوز، الفول السوداني أو البيض حسب النكهة.
                </p>
              </div>
              <div className="space-y-3">
                {Object.entries(store.boxCounts).map(([idStr, count]) => {
                  const f = FLAVOURS[Number(idStr)];
                  if (!f) return null;
                  return (
                    <div key={f.id} className="p-4 rounded-2xl bg-white border border-[#3a1e1e]/10 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-ruqaa text-2xl">{f.name}</span>
                        <span className="text-xs font-bold text-[#3a1e1e]/60 tabular-nums">
                          {count} × {f.weight}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-[#3a1e1e]/75">{f.ingredients}</p>
                      <p className="text-xs font-bold text-[#d55575]">يحتوي على: {f.contains}</p>
                    </div>
                  );
                })}
                {extraEntries.map(({ product, qty }) => (
                  <div key={product.id} className="p-4 rounded-2xl bg-white border border-[#3a1e1e]/10 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-ruqaa text-2xl">{product.name}</span>
                      <span className="text-xs font-bold text-[#3a1e1e]/60 tabular-nums">
                        {qty} × {product.weight}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#3a1e1e]/75">{product.ingredients}</p>
                    <p className="text-xs font-bold text-[#d55575]">يحتوي على: {product.contains}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* MY BOX & CART SHEET (STEP 01/05) */}
          {current.type === 'box' && (
            <div className="space-y-6">
              {/* Free shipping progress bar */}
              <div className="p-3.5 rounded-2xl bg-white border border-[#3a1e1e]/10">
                <div className="flex items-center justify-between text-xs font-bold mb-2">
                  {store.qualifiesFreeShipping ? (
                    <span className="text-[#1f6f43]">مبروك! حصلت على توصيل مبرّد مجاني بالكامل</span>
                  ) : (
                    <span>
                      أضف بقيمة{' '}
                      <strong className="text-[#d55575] tabular-nums">
                        {formatEGP(amountToFreeShipping)}
                      </strong>{' '}
                      للحصول على توصيل مجاني
                    </span>
                  )}
                  <span className="tabular-nums text-[#3a1e1e]/55">
                    {formatEGP(FREE_SHIPPING_THRESHOLD_EGP)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#f1e5dc] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (store.discountedMerchandiseEgp / FREE_SHIPPING_THRESHOLD_EGP) * 100)}%`,
                      backgroundColor: store.qualifiesFreeShipping ? '#2f855a' : '#d55575',
                    }}
                  />
                </div>
              </div>

              {/* Box Builder Header + Undo */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-ruqaa text-2xl text-[#3a1e1e]">صندوق ألواح البروتين — كم لوحاً تشتهي؟</h3>
                  {store.undoStack.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const label = store.undoBox();
                        if (label) onToast('تم التراجع', label);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#d55575] hover:underline cursor-pointer shrink-0"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      <span>تراجع</span>
                    </button>
                  )}
                </div>

                {/* 3 Box Size Choices */}
                <div className="grid grid-cols-3 gap-2">
                  {BOX_SIZES.map((sz) => {
                    const active = store.boxSize === sz;
                    const sub = sz === 6 ? '1 لكل يوم' : sz === 12 ? '2 لكل يوم' : '3 لكل يوم';
                    return (
                      <button
                        key={sz}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleSizeClick(sz)}
                        className={`pressable p-3 rounded-2xl border-2 text-center cursor-pointer ${
                          active
                            ? 'bg-[#3a1e1e] text-[#fff8f3] border-[#3a1e1e]'
                            : 'bg-white text-[#3a1e1e] border-[#3a1e1e]/15 hover:border-[#3a1e1e]'
                        }`}
                      >
                        <div className="font-extrabold text-base tabular-nums">{sz} ألواح</div>
                        <div className={`text-[11px] mt-0.5 ${active ? 'text-[#fff8f3]/75' : 'text-[#3a1e1e]/55'}`}>
                          {sub}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Pink Carton */}
                {renderCarton(true)}

                {/* Packed Count + Remix */}
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold tabular-nums">
                    تم تعبئة {store.packedCount} من {store.boxSize} ألواح
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={store.mixBox}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#d55575] hover:underline cursor-pointer"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      <span>{store.isBoxFull ? 'إعادة خلط النكهات' : 'املأ بتشكيلة متنوعة'}</span>
                    </button>
                    {store.packedCount > 0 && (
                      <button
                        type="button"
                        onClick={store.emptyBox}
                        className="text-xs font-bold text-[#3a1e1e]/55 hover:text-[#3a1e1e] cursor-pointer"
                      >
                        تفريغ
                      </button>
                    )}
                  </div>
                </div>

                {/* Quick Per-Flavour Steppers */}
                <div className="space-y-2 pt-1">
                  {FLAVOURS.filter((f) => !f.soldOut).map((f) => {
                    const count = store.boxCounts[f.id] || 0;
                    return (
                      <div
                        key={f.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-white border border-[#3a1e1e]/10"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className={`foil f${f.id} h-11`} aria-hidden="true" />
                          <div className="min-w-0">
                            <div className="font-bold text-sm truncate">{f.name}</div>
                            <div className="text-xs text-[#3a1e1e]/55 tabular-nums">{formatEGP(f.priceEgp)}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={count === 0}
                            onClick={() => store.removeBar(f.id)}
                            aria-label={`إنقاص ${f.name}`}
                            className="pressable w-8 h-8 rounded-full border border-[#3a1e1e]/25 flex items-center justify-center disabled:opacity-30 hover:bg-[#3a1e1e] hover:text-[#fff8f3] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-extrabold tabular-nums">{count}</span>
                          <button
                            type="button"
                            onClick={() => {
                              if (store.packedCount >= 18) {
                                onPush({ type: 'make-room', flavourId: f.id });
                              } else {
                                store.addBars(f.id, 1);
                              }
                            }}
                            aria-label={`زيادة ${f.name}`}
                            className="pressable w-8 h-8 rounded-full border border-[#3a1e1e]/25 flex items-center justify-center hover:bg-[#3a1e1e] hover:text-[#fff8f3] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* EXTRA STORE PRODUCTS IN CART */}
              {extraEntries.length > 0 && (
                <div className="space-y-3 pt-4 border-t border-[#3a1e1e]/10">
                  <div className="flex items-center justify-between">
                    <h3 className="font-ruqaa text-2xl text-[#3a1e1e]">منتجات المتجر الإضافية</h3>
                    <span className="text-xs font-bold text-[#3a1e1e]/60 tabular-nums">
                      {formatEGP(store.extraSubtotalEgp)}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {extraEntries.map(({ product, qty }) => (
                      <div
                        key={product.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-[#3a1e1e]/10"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-14 h-12 rounded-xl overflow-hidden flex items-center justify-center shrink-0"
                            style={{ backgroundColor: product.bgTint }}
                          >
                            {product.isBundleFoil ? (
                              <span className="foil f0 h-10" aria-hidden="true" />
                            ) : (
                              <img
                                src={product.image}
                                alt={product.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-sm truncate">{product.name}</div>
                            <div className="text-xs text-[#3a1e1e]/60 tabular-nums">
                              {formatEGP(product.priceEgp)} للقطعة
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => store.updateExtraQty(product.id, -1)}
                            aria-label={`إنقاص ${product.name}`}
                            className="pressable w-8 h-8 rounded-full border border-[#3a1e1e]/25 flex items-center justify-center hover:bg-[#3a1e1e] hover:text-[#fff8f3] cursor-pointer"
                          >
                            {qty === 1 ? <Trash2 className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
                          </button>
                          <span className="w-6 text-center text-sm font-extrabold tabular-nums">{qty}</span>
                          <button
                            type="button"
                            onClick={() => store.updateExtraQty(product.id, 1)}
                            aria-label={`زيادة ${product.name}`}
                            className="pressable w-8 h-8 rounded-full border border-[#3a1e1e]/25 flex items-center justify-center hover:bg-[#3a1e1e] hover:text-[#fff8f3] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Promo Code */}
              <div className="pt-4 border-t border-[#3a1e1e]/10 space-y-2">
                <label className="text-xs font-bold text-[#3a1e1e]/70 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5" />
                  <span>لديك كود خصم؟ (جرّب NIBBO10 لخصم 10%)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="أدخل كود الخصم"
                    className="flex-1 px-4 py-2.5 rounded-full bg-white border border-[#3a1e1e]/15 text-sm uppercase focus:outline-none focus:border-[#3a1e1e]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    className="pressable px-5 py-2.5 rounded-full bg-[#3a1e1e] text-[#fff8f3] text-xs font-bold cursor-pointer"
                  >
                    تطبيق
                  </button>
                </div>
                {promoFeedback && (
                  <p
                    className={`text-xs font-bold ${
                      store.promoDiscountEgp > 0 ? 'text-[#1f6f43]' : 'text-[#d55575]'
                    }`}
                  >
                    {promoFeedback}
                  </p>
                )}
              </div>

              {/* Action links */}
              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  onClick={() => onPush({ type: 'gift-note' })}
                  className="pressable w-full flex items-center justify-between p-3.5 rounded-2xl bg-white border border-[#3a1e1e]/10 hover:border-[#3a1e1e] text-sm font-bold cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Gift className="w-4 h-4 text-[#d55575]" />
                    <span>
                      {store.state.noteText ? 'تعديل بطاقة الإهداء المضافة' : 'أضف بطاقة إهداء ثلاثية الأبعاد (مجانية)'}
                    </span>
                  </span>
                  <ChevronLeft className="w-4 h-4 text-[#3a1e1e]/50" />
                </button>

                {store.totalItemsCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onPush({ type: 'box-ingredients' })}
                    className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-white border border-[#3a1e1e]/10 hover:border-[#3a1e1e] text-sm font-bold cursor-pointer"
                  >
                    <span>المكونات ومسببات الحساسية لكل الأصناف</span>
                    <ChevronLeft className="w-4 h-4 text-[#3a1e1e]/50" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* PICK / SWAP A SLOT SHEET */}
          {current.type === 'pick-slot' && (
            <div className="space-y-3">
              <p className="text-sm text-[#3a1e1e]/75 mb-4">
                اختر النكهة التي تريد وضعها في الخانة رقم{' '}
                <strong className="tabular-nums">{current.slotIndex + 1}</strong>:
              </p>
              {FLAVOURS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  disabled={f.soldOut}
                  onClick={() => {
                    store.replaceSlot(current.slotIndex, f.id);
                    onPop();
                  }}
                  className="pressable w-full flex items-center gap-4 p-3.5 rounded-2xl bg-white border border-[#3a1e1e]/10 hover:border-[#3a1e1e] disabled:opacity-45 text-right cursor-pointer"
                >
                  <span className={`foil f${f.id} h-16`} aria-hidden="true" />
                  <div className="flex-1">
                    <div className="font-ruqaa text-2xl">{f.name}</div>
                    <div className="text-xs text-[#3a1e1e]/60">{f.coat}</div>
                  </div>
                  <span className="text-sm font-extrabold tabular-nums">
                    {f.soldOut ? 'نفذت' : formatEGP(f.priceEgp)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* MAKE ROOM SHEET */}
          {current.type === 'make-room' && (() => {
            const target = FLAVOURS[current.flavourId];
            return (
              <div className="space-y-5">
                <p className="text-sm leading-relaxed text-[#3a1e1e]/80">
                  صندوقك ممتلئ بالكامل ({store.boxSize} لوح). اختر نكهة من الصندوق لاستبدالها بلوح{' '}
                  <strong>{target?.name}</strong>:
                </p>
                {store.canGrow && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextSz = store.boxSize === 6 ? 12 : 18;
                      store.resizeBox(nextSz);
                      store.addBars(current.flavourId, 1);
                      onPop();
                    }}
                    className="pressable w-full p-4 rounded-2xl bg-[#3a1e1e] text-[#fff8f3] font-bold text-sm cursor-pointer"
                  >
                    ترقية إلى صندوق {store.boxSize === 6 ? 12 : 18} لوح وإضافة {target?.name}
                  </button>
                )}
                <div className="space-y-2.5">
                  {Object.entries(store.boxCounts).map(([idStr, cnt]) => {
                    const flv = FLAVOURS[Number(idStr)];
                    if (!flv) return null;
                    return (
                      <button
                        key={flv.id}
                        type="button"
                        onClick={() => {
                          store.replaceFlavourWith(flv.id, current.flavourId);
                          onPop();
                        }}
                        className="pressable w-full flex items-center justify-between p-3.5 rounded-2xl bg-white border border-[#3a1e1e]/15 hover:border-[#3a1e1e] cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <span className={`foil f${flv.id} h-14`} aria-hidden="true" />
                          <div className="text-right">
                            <div className="font-bold text-sm">استبدل لوح {flv.name}</div>
                            <div className="text-xs text-[#3a1e1e]/55">متوفر منه {cnt} في الصندوق</div>
                          </div>
                        </div>
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* SHRINK BOX PREVIEW SHEET */}
          {current.type === 'shrink' && (() => {
            const filled = store.state.slots.filter((s): s is number => s !== null);
            const removed = filled.slice(current.targetSize);
            return (
              <div className="space-y-5">
                <p className="text-sm text-[#3a1e1e]/80 leading-relaxed">
                  التصغير إلى صندوق <strong className="tabular-nums">{current.targetSize} ألواح</strong> سيحتفظ بأول{' '}
                  {current.targetSize} ألواح ويزيل{' '}
                  <strong className="tabular-nums">{removed.length}</strong> لوحاً زائداً:
                </p>
                <div className="p-4 rounded-2xl bg-white border border-[#3a1e1e]/10 space-y-2">
                  <div className="text-xs font-bold text-[#d55575]">الألواح التي ستُزال:</div>
                  <div className="flex flex-wrap gap-2">
                    {removed.map((id, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3a1e1e]/80 bg-[#f7efe8] px-3 py-1.5 rounded-full"
                      >
                        {FLAVOURS[id]?.name}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    store.resizeBox(current.targetSize);
                    onPop();
                  }}
                  className="pressable w-full py-3.5 rounded-full bg-[#3a1e1e] text-[#fff8f3] font-bold text-sm cursor-pointer"
                >
                  تأكيد التصغير إلى {current.targetSize} ألواح
                </button>
              </div>
            );
          })()}

          {/* DELIVERY SHEET (STEP 02/05) */}
          {current.type === 'delivery' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-ruqaa text-3xl text-[#3a1e1e]">طازج ومبرّد لباب بيتك.</h3>
                <p className="text-xs text-[#3a1e1e]/65 mt-1 flex items-center gap-1.5">
                  <CalendarClock className="w-3.5 h-3.5" />
                  <span>آخر موعد لحجز التوصيل الصباحي للغد هو الساعة 2:00 ظهراً بتوقيت مصر.</span>
                </p>
              </div>

              {/* 3 Days Selector */}
              <div className="space-y-2">
                <div className="text-xs font-extrabold text-[#3a1e1e]/60">اختر يوم التوصيل</div>
                <div className="grid grid-cols-3 gap-2">
                  {deliveryDays.map((d) => {
                    const active = store.state.deliveryDay === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => store.setDeliveryDay(d.id)}
                        className={`pressable p-3 rounded-2xl border-2 text-center cursor-pointer ${
                          active
                            ? 'bg-[#3a1e1e] text-[#fff8f3] border-[#3a1e1e]'
                            : 'bg-white border-[#3a1e1e]/15 hover:border-[#3a1e1e]'
                        }`}
                      >
                        <div className="font-bold text-sm">{d.shortLabel}</div>
                        <div className={`text-[11px] mt-0.5 ${active ? 'text-[#fff8f3]/75' : 'text-[#3a1e1e]/55'}`}>
                          {d.isTomorrow ? 'أسرع موعد' : 'متاح'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Delivery Windows */}
              <div className="space-y-2.5">
                <div className="text-xs font-extrabold text-[#3a1e1e]/60">فترة التوصيل</div>
                {store.state.deliveryDay === 0 && store.tomorrowMorningClosed && (
                  <div className="p-3 rounded-xl bg-[#f7bdcb]/40 text-xs font-bold text-[#3a1e1e]">
                    تجاوزنا الساعة 2:00 ظهراً — تم اختيار الفترة المسائية تلقائياً للغد.
                  </div>
                )}
                {DELIVERY_WINDOWS.map((win) => {
                  const closed = store.state.deliveryDay === 0 && win.id === 'morning' && store.tomorrowMorningClosed;
                  const active = store.state.deliveryWindow === win.id && !closed;
                  return (
                    <button
                      key={win.id}
                      type="button"
                      disabled={closed}
                      aria-pressed={active}
                      onClick={() => store.setDeliveryWindow(win.id)}
                      className={`pressable w-full flex items-center justify-between gap-3 p-4 rounded-2xl border-2 text-right cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        active
                          ? 'bg-white border-[#3a1e1e]'
                          : 'bg-white/60 border-[#3a1e1e]/12 hover:border-[#3a1e1e]/40'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            active ? 'border-[#3a1e1e] bg-[#3a1e1e]' : 'border-[#3a1e1e]/35'
                          }`}
                        >
                          {active && <span className="w-2 h-2 rounded-full bg-[#fff8f3]" />}
                        </span>
                        <div>
                          <div className={`font-bold text-sm ${closed ? 'line-through' : ''}`}>
                            {win.name} · {win.hours}
                          </div>
                          <div className="text-xs text-[#3a1e1e]/60 mt-0.5">
                            {closed ? 'مغلق لليوم (بعد الساعة 2 ظهراً)' : win.desc}
                          </div>
                        </div>
                      </div>
                      <span className="text-sm font-extrabold tabular-nums shrink-0">
                        {closed
                          ? 'مغلق'
                          : store.qualifiesFreeShipping
                            ? 'مجاني'
                            : formatEGP(win.priceEgp)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Egyptian Addresses */}
              <div className="space-y-2.5">
                <div className="text-xs font-extrabold text-[#3a1e1e]/60">عنوان التوصيل في مصر</div>
                {EGYPT_STOPS.map((stop) => {
                  const active = store.state.selectedStop === stop.id;
                  return (
                    <button
                      key={stop.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => store.setSelectedStop(stop.id)}
                      className={`pressable w-full flex items-start gap-3 p-3.5 rounded-2xl border-2 text-right cursor-pointer ${
                        active ? 'bg-white border-[#3a1e1e]' : 'bg-white/60 border-[#3a1e1e]/12'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          active ? 'border-[#3a1e1e] bg-[#3a1e1e]' : 'border-[#3a1e1e]/35'
                        }`}
                      >
                        {active && <span className="w-2 h-2 rounded-full bg-[#fff8f3]" />}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-sm">
                          {stop.name} · <span className="text-[#3a1e1e]/60">{stop.governorate}</span>
                        </div>
                        <div className="text-xs text-[#3a1e1e]/70 mt-0.5">{stop.address}</div>
                        <div className="text-xs text-[#3a1e1e]/50 mt-0.5 tabular-nums" dir="ltr">
                          {stop.phone}
                        </div>
                      </div>
                    </button>
                  );
                })}

                {/* Custom Egyptian Address */}
                <div
                  className={`p-4 rounded-2xl border-2 transition-colors ${
                    store.state.selectedStop === -1
                      ? 'bg-white border-[#3a1e1e]'
                      : 'bg-white/60 border-[#3a1e1e]/12'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => store.setSelectedStop(-1)}
                    className="w-full flex items-center gap-3 text-right font-bold text-sm cursor-pointer"
                  >
                    <span
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        store.state.selectedStop === -1
                          ? 'border-[#3a1e1e] bg-[#3a1e1e]'
                          : 'border-[#3a1e1e]/35'
                      }`}
                    >
                      {store.state.selectedStop === -1 && (
                        <span className="w-2 h-2 rounded-full bg-[#fff8f3]" />
                      )}
                    </span>
                    <span>إدخال عنوان جديد بنفسي</span>
                  </button>

                  {store.state.selectedStop === -1 && (
                    <div className="mt-4 space-y-3">
                      <input
                        type="text"
                        value={store.state.customAddress.name}
                        onChange={(e) => store.setCustomAddress({ name: e.target.value })}
                        placeholder="الاسم الكامل للمستلم"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#fff8f3] border border-[#3a1e1e]/15 text-sm focus:outline-none focus:border-[#3a1e1e]"
                      />
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          type="tel"
                          dir="ltr"
                          value={store.state.customAddress.phone}
                          onChange={(e) => store.setCustomAddress({ phone: e.target.value })}
                          placeholder="01xxxxxxxxx"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#fff8f3] border border-[#3a1e1e]/15 text-sm text-right focus:outline-none focus:border-[#3a1e1e]"
                        />
                        <select
                          value={store.state.customAddress.governorate}
                          onChange={(e) => store.setCustomAddress({ governorate: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-xl bg-[#fff8f3] border border-[#3a1e1e]/15 text-sm font-bold focus:outline-none focus:border-[#3a1e1e]"
                        >
                          {EGYPT_GOVERNORATES.map((g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))}
                        </select>
                      </div>
                      <input
                        type="text"
                        value={store.state.customAddress.address}
                        onChange={(e) => store.setCustomAddress({ address: e.target.value })}
                        placeholder="المنطقة، اسم الشارع، رقم العمارة والشقة"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#fff8f3] border border-[#3a1e1e]/15 text-sm focus:outline-none focus:border-[#3a1e1e]"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 3D FOLDING GIFT NOTE SHEET (STEP 03/05) */}
          {current.type === 'gift-note' && (
            <div className="space-y-6">
              {/* Cover Pills */}
              <div className="flex items-center justify-center gap-2">
                {['لأجلك!', 'عيد ميلاد سعيد', 'شكراً لك!'].map((label, idx) => {
                  const active = store.state.noteCover === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        if (store.state.noteCover === idx) return;
                        setNoteOpen(false);
                        setCoverFading(true);
                        store.setNoteCover(idx);
                        window.setTimeout(() => setCoverFading(false), 225);
                      }}
                      className={`pressable px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${
                        active
                          ? 'bg-[#3a1e1e] text-[#fff8f3]'
                          : 'bg-white border border-[#3a1e1e]/15 text-[#3a1e1e] hover:border-[#3a1e1e]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* 3D Note Card Stage */}
              <div className="gift-stage py-4 flex flex-col items-center">
                <div className={`gift-card-wrap ${noteOpen ? 'is-open' : ''}`}>
                  {/* Inside Right Page (Handwritten message) */}
                  <div className="gift-page-inside-right flex flex-col items-center justify-between p-4 text-center">
                    <span className="text-[10px] font-bold text-[#3a1e1e]/40">رسالتك بخط الرقعة</span>
                    <div
                      className="font-ruqaa text-[#3a1e1e] leading-relaxed break-words w-full px-1 my-auto"
                      style={{ fontSize: `${noteFontSize}px` }}
                    >
                      {store.state.noteText || 'ستة ألواح.. ست استراحات لذيذة. بالعافية!'}
                    </div>
                    <Heart className="w-5 h-5 text-[#d55575] fill-[#d55575]/25 shrink-0" />
                  </div>

                  {/* Folding Front Cover + Inside Left Page */}
                  <div
                    className="gift-cover-fold"
                    onClick={() => setNoteOpen((v) => !v)}
                    role="button"
                    tabIndex={0}
                    aria-label={noteOpen ? 'اطوِ البطاقة' : 'افتح البطاقة'}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setNoteOpen((v) => !v);
                      }
                    }}
                  >
                    {/* Front SVG Cover */}
                    <div
                      className="gift-face transition-opacity duration-200"
                      style={{ opacity: coverFading ? 0.25 : 1 }}
                    >
                      <GiftCoverSvg coverIndex={store.state.noteCover} />
                    </div>

                    {/* Inside Left Page (2 taped packs + wordmark) */}
                    <div className="gift-face gift-face-back flex flex-col items-center justify-center p-4 gap-3">
                      <div className="flex items-end justify-center gap-2">
                        <span className="foil f0 h-20 -rotate-12" aria-hidden="true" />
                        <span className="foil f3 h-20 rotate-12" aria-hidden="true" />
                      </div>
                      <span className="font-ruqaa text-2xl text-[#d55575]">نيبو!</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setNoteOpen((v) => !v)}
                  className="mt-5 text-xs font-bold text-[#3a1e1e] underline underline-offset-4 cursor-pointer"
                >
                  {noteOpen ? 'اطوِ البطاقة' : 'افتح البطاقة للمعاينة'}
                </button>
              </div>

              {/* Message Textarea */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <label htmlFor="gift-note-input">اكتب رسالتك (اختياري)</label>
                  <span className="text-[#3a1e1e]/55 tabular-nums">
                    {store.state.noteText.length} / 120
                  </span>
                </div>
                <textarea
                  id="gift-note-input"
                  rows={3}
                  maxLength={120}
                  value={store.state.noteText}
                  onFocus={() => setNoteOpen(true)}
                  onChange={(e) => {
                    setNoteOpen(true);
                    store.setNoteText(e.target.value);
                  }}
                  placeholder="ستة ألواح، ست استراحات لذيذة. من يصل للمطبخ أولاً له النصيب الأكبر!"
                  className="w-full p-3.5 rounded-2xl bg-white border border-[#3a1e1e]/15 text-sm leading-relaxed focus:outline-none focus:border-[#3a1e1e] resize-none"
                />
                <div className="flex items-center gap-4 text-xs font-bold">
                  {store.state.noteText && (
                    <button
                      type="button"
                      onClick={store.clearNote}
                      className="text-[#d55575] hover:underline cursor-pointer"
                    >
                      مسح الرسالة
                    </button>
                  )}
                  {store.noteUndo && !store.state.noteText && (
                    <button
                      type="button"
                      onClick={store.restoreNote}
                      className="text-[#3a1e1e] hover:underline cursor-pointer"
                    >
                      استعادة الرسالة السابقة
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* EGYPTIAN PAYMENT OPTIONS SHEET (STEP 04/05) */}
          {current.type === 'payment' && (
            <div className="space-y-5">
              <div>
                <h3 className="font-ruqaa text-3xl text-[#3a1e1e]">اختر طريقة الدفع بالجنيه المصري</h3>
                <p className="text-xs text-[#3a1e1e]/65 mt-1">
                  جميع وسائل الدفع المصرية متاحة — الإجمالي الحالي:{' '}
                  <strong className="text-[#3a1e1e] tabular-nums">{formatEGP(store.grandTotalEgp)}</strong>
                </p>
              </div>

              <div className="space-y-3">
                {PAYMENT_METHODS.map((method) => {
                  const active = store.state.paymentMethod === method.id;
                  const IconComp =
                    method.id === 'instapay'
                      ? Building2
                      : method.id === 'wallet'
                        ? Smartphone
                        : method.id === 'card'
                          ? CreditCard
                          : method.id === 'cod'
                            ? Banknote
                            : Sparkles;
                  const installmentVal = Math.ceil(store.grandTotalEgp / 3);

                  return (
                    <div
                      key={method.id}
                      className={`rounded-2xl border-2 transition-colors overflow-hidden ${
                        active ? 'bg-white border-[#3a1e1e]' : 'bg-white/65 border-[#3a1e1e]/12'
                      }`}
                    >
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => store.setPaymentMethod(method.id)}
                        className="w-full flex items-start gap-3 p-4 text-right cursor-pointer"
                      >
                        <span
                          className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            active ? 'border-[#3a1e1e] bg-[#3a1e1e]' : 'border-[#3a1e1e]/35'
                          }`}
                        >
                          {active && <span className="w-2 h-2 rounded-full bg-[#fff8f3]" />}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-sm flex items-center gap-2">
                              <IconComp className="w-4 h-4 text-[#d55575] shrink-0" />
                              <span>{method.name}</span>
                            </span>
                          </div>
                          <p className="text-xs text-[#3a1e1e]/65 mt-1">{method.subtitle}</p>
                        </div>
                      </button>

                      {/* Method-specific local EGP details */}
                      {active && (
                        <div className="px-4 pb-4 pt-1 border-t border-[#3a1e1e]/8 bg-[#fff8f3]/70 space-y-3">
                          {method.id === 'instapay' && (
                            <>
                              <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white border border-[#3a1e1e]/12">
                                <div>
                                  <div className="text-[11px] text-[#3a1e1e]/55">عنوان إنستا باي للمتجر (IPA)</div>
                                  <div className="font-extrabold text-sm tabular-nums" dir="ltr">
                                    nibbo.eg@instapay
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard?.writeText('nibbo.eg@instapay').catch(() => {});
                                    setCopiedIpa(true);
                                    window.setTimeout(() => setCopiedIpa(false), 1800);
                                  }}
                                  className="pressable inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#3a1e1e] text-[#fff8f3] text-xs font-bold cursor-pointer"
                                >
                                  {copiedIpa ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                  <span>{copiedIpa ? 'تم النسخ' : 'نسخ'}</span>
                                </button>
                              </div>
                              <input
                                type="text"
                                dir="ltr"
                                value={store.state.paymentDetails.instapayHandle}
                                onChange={(e) => store.setPaymentDetails({ instapayHandle: e.target.value })}
                                placeholder="yourname@instapay أو رقم الموبايل (اختياري)"
                                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#3a1e1e]/15 text-sm text-right focus:outline-none focus:border-[#3a1e1e]"
                              />
                            </>
                          )}

                          {method.id === 'wallet' && (
                            <>
                              <div className="grid grid-cols-3 gap-2">
                                {[
                                  { id: 'vodafone' as const, label: 'فودافون كاش' },
                                  { id: 'orange' as const, label: 'أورنج كاش' },
                                  { id: 'etisalat' as const, label: 'اتصالات كاش' },
                                ].map((prov) => (
                                  <button
                                    key={prov.id}
                                    type="button"
                                    onClick={() => store.setPaymentDetails({ walletProvider: prov.id })}
                                    className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                                      store.state.paymentDetails.walletProvider === prov.id
                                        ? 'bg-[#3a1e1e] text-[#fff8f3] border-[#3a1e1e]'
                                        : 'bg-white text-[#3a1e1e] border-[#3a1e1e]/15'
                                    }`}
                                  >
                                    {prov.label}
                                  </button>
                                ))}
                              </div>
                              <input
                                type="tel"
                                dir="ltr"
                                value={store.state.paymentDetails.walletNumber}
                                onChange={(e) => store.setPaymentDetails({ walletNumber: e.target.value })}
                                placeholder="رقم المحفظة المصرية (01xxxxxxxxx)"
                                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#3a1e1e]/15 text-sm text-right focus:outline-none focus:border-[#3a1e1e]"
                              />
                            </>
                          )}

                          {method.id === 'card' && (
                            <div className="space-y-2.5">
                              <div className="text-[11px] font-bold text-[#d55575]">
                                معاينة آمنة فقط — لا تُدخل بيانات بطاقة حقيقية ولا يتم أي خصم.
                              </div>
                              <input
                                type="text"
                                value={store.state.paymentDetails.cardName}
                                onChange={(e) => store.setPaymentDetails({ cardName: e.target.value })}
                                placeholder="الاسم على البطاقة (مثال: تالي شريف)"
                                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#3a1e1e]/15 text-sm focus:outline-none focus:border-[#3a1e1e]"
                              />
                              <input
                                type="text"
                                dir="ltr"
                                maxLength={4}
                                value={store.state.paymentDetails.cardLast4}
                                onChange={(e) =>
                                  store.setPaymentDetails({ cardLast4: e.target.value.replace(/\D/g, '') })
                                }
                                placeholder="آخر 4 أرقام للمعاينة (مثال: 4242)"
                                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#3a1e1e]/15 text-sm text-right focus:outline-none focus:border-[#3a1e1e]"
                              />
                            </div>
                          )}

                          {method.id === 'cod' && (
                            <div className="text-xs leading-relaxed text-[#3a1e1e]/80">
                              سيقوم المندوب بتحصيل مبلغ{' '}
                              <strong className="text-[#3a1e1e] tabular-nums">
                                {formatEGP(store.grandTotalEgp)}
                              </strong>{' '}
                              نقداً أو عبر ماكينة الفيزا المحمولة عند استلامك الطلب.{' '}
                              {store.qualifiesFreeShipping
                                ? 'تم إعفاؤك من رسوم الدفع عند الاستلام لأن طلبك تجاوز 600 ج.م!'
                                : 'تُضاف 15 ج.م رسوم تحصيل وتُعفى للطلبات فوق 600 ج.م.'}
                            </div>
                          )}

                          {method.id === 'valu' && (
                            <div className="space-y-2.5">
                              <div className="p-3 rounded-xl bg-white border border-[#3a1e1e]/12 flex items-center justify-between text-xs">
                                <span>خطة 3 دفعات شهرية (0% فوائد)</span>
                                <strong className="text-[#d55575] tabular-nums">
                                  {formatEGP(installmentVal)} × 3 شهور
                                </strong>
                              </div>
                              <input
                                type="tel"
                                dir="ltr"
                                value={store.state.paymentDetails.valuPhone}
                                onChange={(e) => store.setPaymentDetails({ valuPhone: e.target.value })}
                                placeholder="رقم الموبايل المسجل في فاليو / سيمبل"
                                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#3a1e1e]/15 text-sm text-right focus:outline-none focus:border-[#3a1e1e]"
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* REVIEW SHEET (STEP 05/05) */}
          {current.type === 'review' && (
            <div className="space-y-5">
              <p className="text-xs font-bold text-[#d55575]">
                معاينة إتمام الطلب · تأكد من تفاصيل صندوقك وبيانات التوصيل والدفع
              </p>

              {store.packedCount > 0 && renderCarton(false, true)}

              {/* Itemized List */}
              <div className="p-4 rounded-2xl bg-white border border-[#3a1e1e]/10 space-y-2.5 text-sm">
                <div className="font-ruqaa text-2xl text-[#3a1e1e] pb-1 border-b border-[#3a1e1e]/8">
                  ملخص الأصناف
                </div>
                {Object.entries(store.boxCounts).map(([idStr, cnt]) => {
                  const f = FLAVOURS[Number(idStr)];
                  if (!f) return null;
                  return (
                    <div key={f.id} className="flex items-center justify-between">
                      <span>
                        {cnt} × لوح {f.name}
                      </span>
                      <span className="font-bold tabular-nums">{formatEGP(cnt * f.priceEgp)}</span>
                    </div>
                  );
                })}
                {extraEntries.map(({ product, qty }) => (
                  <div key={product.id} className="flex items-center justify-between">
                    <span>
                      {qty} × {product.name}
                    </span>
                    <span className="font-bold tabular-nums">{formatEGP(qty * product.priceEgp)}</span>
                  </div>
                ))}

                <div className="pt-2.5 border-t border-[#3a1e1e]/10 space-y-1.5 text-xs">
                  {store.promoDiscountEgp > 0 && (
                    <div className="flex items-center justify-between text-[#1f6f43] font-bold">
                      <span>خصم كود NIBBO10 (10%)</span>
                      <span className="tabular-nums">− {formatEGP(store.promoDiscountEgp)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[#3a1e1e]/75">
                    <span>التوصيل ({store.selectedWindowObj.name})</span>
                    <span className="font-bold tabular-nums">
                      {store.deliveryFeeEgp === 0 ? 'مجاني' : formatEGP(store.deliveryFeeEgp)}
                    </span>
                  </div>
                  {store.paymentFeeEgp > 0 && (
                    <div className="flex items-center justify-between text-[#3a1e1e]/75">
                      <span>رسوم الدفع عند الاستلام</span>
                      <span className="font-bold tabular-nums">{formatEGP(store.paymentFeeEgp)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-base font-extrabold text-[#3a1e1e] pt-1.5">
                    <span>الإجمالي النهائي</span>
                    <span className="tabular-nums">{formatEGP(store.grandTotalEgp)}</span>
                  </div>
                </div>
              </div>

              {/* Delivery Recap */}
              <div className="p-4 rounded-2xl bg-white border border-[#3a1e1e]/10 flex items-start justify-between gap-3">
                <div className="text-xs space-y-1">
                  <div className="font-extrabold text-[#3a1e1e]/55">التوصيل</div>
                  <div className="font-bold text-sm text-[#3a1e1e]">
                    {selectedDayObj.label} · {store.selectedWindowObj.hours}
                  </div>
                  <div className="text-[#3a1e1e]/75">
                    {store.activeAddress.name} — {store.activeAddress.governorate}،{' '}
                    {store.activeAddress.address}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onPush({ type: 'delivery' })}
                  className="text-xs font-bold text-[#d55575] underline cursor-pointer shrink-0"
                >
                  تعديل
                </button>
              </div>

              {/* Payment Recap */}
              <div className="p-4 rounded-2xl bg-white border border-[#3a1e1e]/10 flex items-start justify-between gap-3">
                <div className="text-xs space-y-1">
                  <div className="font-extrabold text-[#3a1e1e]/55">طريقة الدفع</div>
                  <div className="font-bold text-sm text-[#3a1e1e]">{store.selectedPaymentObj.name}</div>
                  {store.state.paymentMethod === 'valu' && (
                    <div className="text-[#d55575] font-bold tabular-nums">
                      3 دفعات شهرية × {formatEGP(Math.ceil(store.grandTotalEgp / 3))} (0% فوائد)
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onPush({ type: 'payment' })}
                  className="text-xs font-bold text-[#d55575] underline cursor-pointer shrink-0"
                >
                  تعديل
                </button>
              </div>

              {/* Gift Note Recap */}
              <div className="p-4 rounded-2xl bg-white border border-[#3a1e1e]/10 flex items-start justify-between gap-3">
                <div className="text-xs space-y-1">
                  <div className="font-extrabold text-[#3a1e1e]/55">بطاقة الإهداء</div>
                  <div className="font-bold text-sm text-[#3a1e1e]">
                    غلاف: {['لأجلك!', 'عيد ميلاد سعيد', 'شكراً لك!'][store.state.noteCover]}
                  </div>
                  <div className="font-ruqaa text-base text-[#3a1e1e]/80">
                    {store.state.noteText || 'بدون رسالة مخصصة'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onPush({ type: 'gift-note' })}
                  className="text-xs font-bold text-[#d55575] underline cursor-pointer shrink-0"
                >
                  تعديل
                </button>
              </div>
            </div>
          )}

          {/* PREVIEW COMPLETE SHEET */}
          {current.type === 'complete' && (
            <div className="space-y-6 text-center py-2">
              <ConfirmationStamp className="w-28 h-28 mx-auto animate-stamp-in" />
              <div>
                <div className="text-xs font-extrabold text-[#d55575] tabular-nums">
                  رقم المعاينة #{current.orderCode}
                </div>
                <h3 className="font-ruqaa text-4xl text-[#3a1e1e] mt-1">تم تأكيد معاينة طلبك!</h3>
                <p className="text-sm text-[#3a1e1e]/70 mt-1.5">
                  هذه معاينة محلية تفاعلية — لم يتم خصم أي مبلغ أو إرسال طلب حقيقي.
                </p>
              </div>

              {store.packedCount > 0 && renderCarton(false, true)}

              <div className="p-5 rounded-3xl bg-white border border-[#3a1e1e]/10 text-right space-y-3 text-sm">
                <div className="font-ruqaa text-2xl text-[#3a1e1e]">
                  قائمة التجهيز ({store.totalItemsCount} قطع)
                </div>
                {Object.entries(store.boxCounts).map(([idStr, cnt]) => {
                  const f = FLAVOURS[Number(idStr)];
                  if (!f) return null;
                  return (
                    <div key={f.id} className="flex justify-between">
                      <span>
                        {cnt} × {f.name}
                      </span>
                      <span className="font-bold tabular-nums">{formatEGP(cnt * f.priceEgp)}</span>
                    </div>
                  );
                })}
                {extraEntries.map(({ product, qty }) => (
                  <div key={product.id} className="flex justify-between">
                    <span>
                      {qty} × {product.name}
                    </span>
                    <span className="font-bold tabular-nums">{formatEGP(qty * product.priceEgp)}</span>
                  </div>
                ))}
                <div className="pt-2.5 border-t border-[#3a1e1e]/10 space-y-1 text-xs text-[#3a1e1e]/75">
                  <div>
                    <strong>الموعد:</strong> {selectedDayObj.label} ({store.selectedWindowObj.hours})
                  </div>
                  <div>
                    <strong>الدفع:</strong> {store.selectedPaymentObj.shortName}
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-[#3a1e1e] pt-2">
                    <span>إجمالي المعاينة</span>
                    <span className="tabular-nums">{formatEGP(store.grandTotalEgp)}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onReplaceTop({ type: 'review' })}
                  className="pressable py-3.5 rounded-full border-2 border-[#3a1e1e] font-bold text-sm cursor-pointer"
                >
                  تعديل المعاينة
                </button>
                <button
                  type="button"
                  onClick={() => {
                    store.clearAllCart();
                    onClose();
                    onToast('شكراً لتجربة نيبو!', 'يمكنك البدء بتشكيلة جديدة في أي وقت');
                  }}
                  className="pressable py-3.5 rounded-full bg-[#3a1e1e] text-[#fff8f3] font-bold text-sm cursor-pointer"
                >
                  تم · طلب جديد
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer per Sheet */}
        {current.type !== 'menu' &&
          current.type !== 'flavours' &&
          current.type !== 'pick-slot' &&
          current.type !== 'make-room' &&
          current.type !== 'shrink' &&
          current.type !== 'box-ingredients' &&
          current.type !== 'complete' && (
            <div className="px-5 sm:px-7 py-4 border-t border-[#3a1e1e]/10 bg-[#fff8f3] shrink-0 space-y-2.5">
              {current.type === 'story' && (
                <button
                  type="button"
                  onClick={() => onReplaceTop({ type: 'flavours' })}
                  className="pressable w-full py-3.5 rounded-full bg-[#3a1e1e] text-[#fff8f3] font-bold text-sm cursor-pointer"
                >
                  تعرّف على النكهات
                </button>
              )}

              {current.type === 'ingredients' && (() => {
                const f = FLAVOURS[current.flavourId];
                if (!f) return null;
                return f.soldOut ? (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectHeroFlavour(f.alternativeId ?? 1);
                      onClose();
                    }}
                    className="pressable w-full py-3.5 rounded-full bg-[#3a1e1e] text-[#fff8f3] font-bold text-sm cursor-pointer"
                  >
                    جرّب لوز محمص ←
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const res = store.addBars(f.id, 1);
                      if (!res.ok) onPush({ type: 'make-room', flavourId: f.id });
                      else {
                        onReplaceTop({ type: 'box' });
                      }
                    }}
                    className="pressable w-full py-3.5 rounded-full bg-[#3a1e1e] text-[#fff8f3] font-bold text-sm cursor-pointer"
                  >
                    أضف لوح {f.name} للصندوق · {formatEGP(f.priceEgp)}
                  </button>
                );
              })()}

              {current.type === 'extra-detail' && (() => {
                const p = EXTRA_PRODUCTS.find((x) => x.id === current.productId);
                if (!p) return null;
                return (
                  <button
                    type="button"
                    onClick={() => {
                      store.addExtraProduct(p.id, 1);
                      onReplaceTop({ type: 'box' });
                    }}
                    className="pressable w-full py-3.5 rounded-full bg-[#3a1e1e] text-[#fff8f3] font-bold text-sm cursor-pointer"
                  >
                    أضف للسلة · {formatEGP(p.priceEgp)}
                  </button>
                );
              })()}

              {current.type === 'box' && (
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-bold text-[#3a1e1e]/55">الإجمالي الفرعي</div>
                    <div className="text-lg font-extrabold tabular-nums">
                      {formatEGP(store.discountedMerchandiseEgp)}
                    </div>
                  </div>
                  {store.totalItemsCount === 0 ? (
                    <button
                      type="button"
                      onClick={store.mixBox}
                      className="pressable px-6 py-3.5 rounded-full bg-[#3a1e1e] text-[#fff8f3] font-bold text-sm cursor-pointer inline-flex items-center gap-2"
                    >
                      <Package className="w-4 h-4" />
                      <span>املأ الصندوق بتشكيلة</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onPush({ type: 'delivery' })}
                      className="pressable px-7 py-3.5 rounded-full bg-[#3a1e1e] text-[#fff8f3] font-bold text-sm cursor-pointer"
                    >
                      التوصيل ←
                    </button>
                  )}
                </div>
              )}

              {current.type === 'delivery' && (
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-bold text-[#3a1e1e]/55">رسوم التوصيل</div>
                    <div className="text-lg font-extrabold tabular-nums">
                      {store.deliveryFeeEgp === 0 ? 'مجاني' : formatEGP(store.deliveryFeeEgp)}
                    </div>
                  </div>
                  {current.standalone ? (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onToast('تم حفظ تفضيلات التوصيل', `${selectedDayObj.label} · ${store.selectedWindowObj.name}`);
                      }}
                      className="pressable px-6 py-3.5 rounded-full bg-[#3a1e1e] text-[#fff8f3] font-bold text-sm cursor-pointer"
                    >
                      حفظ التوصيل ✓
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onPush({ type: 'gift-note' })}
                      className="pressable px-7 py-3.5 rounded-full bg-[#3a1e1e] text-[#fff8f3] font-bold text-sm cursor-pointer"
                    >
                      بطاقة الإهداء ←
                    </button>
                  )}
                </div>
              )}

              {current.type === 'gift-note' && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold text-[#3a1e1e]/65">البطاقة مجانية مع طلبك</span>
                  <button
                    type="button"
                    onClick={() => onPush({ type: 'payment' })}
                    className="pressable px-7 py-3.5 rounded-full bg-[#3a1e1e] text-[#fff8f3] font-bold text-sm cursor-pointer"
                  >
                    طريقة الدفع ←
                  </button>
                </div>
              )}

              {current.type === 'payment' && (
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-bold text-[#3a1e1e]/55">الإجمالي المطلوب</div>
                    <div className="text-lg font-extrabold tabular-nums">
                      {formatEGP(store.grandTotalEgp)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPush({ type: 'review' })}
                    className="pressable px-7 py-3.5 rounded-full bg-[#3a1e1e] text-[#fff8f3] font-bold text-sm cursor-pointer"
                  >
                    مراجعة الطلب ←
                  </button>
                </div>
              )}

              {current.type === 'review' && (
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-bold text-[#3a1e1e]/55">الإجمالي النهائي</div>
                    <div className="text-lg font-extrabold tabular-nums">
                      {formatEGP(store.grandTotalEgp)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const code = `NB-${Math.floor(1000 + Math.random() * 9000)}`;
                      onReplaceTop({ type: 'complete', orderCode: code });
                    }}
                    className="pressable px-7 py-3.5 rounded-full bg-[#d55575] text-[#fff8f3] font-bold text-sm hover:bg-[#c04363] cursor-pointer"
                  >
                    إنهاء وتأكيد المعاينة ✓
                  </button>
                </div>
              )}

              <p className="text-[11px] text-center text-[#3a1e1e]/50 flex items-center justify-center gap-1.5">
                <RotateCcw className="w-3 h-3" />
                <span>معاينة محلية · لن يتم خصم أي مبلغ أو إرسال طلب فعلي</span>
              </p>
            </div>
          )}
      </div>
    </div>
  );
};
