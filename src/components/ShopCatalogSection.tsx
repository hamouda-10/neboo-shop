import React, { useMemo, useState } from 'react';
import {
  EXTRA_PRODUCTS,
  ExtraProduct,
  FLAVOURS,
  Flavour,
  FREE_SHIPPING_THRESHOLD_EGP,
  formatEGP,
} from '../data/catalog';
import { Check, Plus, Search, ShoppingBag, Sparkles, Truck, ShieldCheck, CreditCard } from 'lucide-react';

type StoreCategory = 'all' | 'bars' | 'bites' | 'shakes' | 'bundles';
type SortKey = 'featured' | 'price-asc' | 'protein-desc';

interface ShopCatalogSectionProps {
  boxCounts: Record<number, number>;
  extraCart: Record<string, number>;
  onAddBar: (flavourId: number, e: React.MouseEvent<HTMLButtonElement>) => void;
  onAddExtra: (product: ExtraProduct) => void;
  onInspectFlavour: (flavour: Flavour) => void;
  onInspectExtra: (product: ExtraProduct) => void;
  onOpenBox: () => void;
  onSelectHeroFlavour: (flavourId: number) => void;
}

const CATEGORIES: { id: StoreCategory; label: string }[] = [
  { id: 'all', label: 'جميع المنتجات' },
  { id: 'bars', label: 'ألواح البروتين' },
  { id: 'bites', label: 'كوكيز وكرات البروتين' },
  { id: 'shakes', label: 'جرانولا ومشروبات' },
  { id: 'bundles', label: 'باقات التوفير' },
];

export const ShopCatalogSection: React.FC<ShopCatalogSectionProps> = ({
  boxCounts,
  extraCart,
  onAddBar,
  onAddExtra,
  onInspectFlavour,
  onInspectExtra,
  onOpenBox,
  onSelectHeroFlavour,
}) => {
  const [category, setCategory] = useState<StoreCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('featured');
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const triggerAddedFeedback = (key: string) => {
    setJustAddedId(key);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === key ? null : curr));
    }, 1100);
  };

  // Unified list of catalog cards (both signature protein bars & extra protein snacks)
  const items = useMemo(() => {
    type UnifiedItem =
      | { kind: 'bar'; id: string; flavour: Flavour; price: number; protein: number; cat: StoreCategory; search: string }
      | { kind: 'extra'; id: string; product: ExtraProduct; price: number; protein: number; cat: StoreCategory; search: string };

    const all: UnifiedItem[] = [
      ...EXTRA_PRODUCTS.map((p): UnifiedItem => ({
        kind: 'extra',
        id: p.id,
        product: p,
        price: p.priceEgp,
        protein: p.proteinGrams,
        cat: p.category,
        search: `${p.name} ${p.subtitle} ${p.categoryLabel} ${p.description}`.toLowerCase(),
      })),
      ...FLAVOURS.map((f): UnifiedItem => ({
        kind: 'bar',
        id: `bar-${f.id}`,
        flavour: f,
        price: f.priceEgp,
        protein: f.proteinGrams,
        cat: 'bars',
        search: `${f.name} ${f.coat} ألواح بروتين ${f.description}`.toLowerCase(),
      })),
    ];

    const q = searchQuery.trim().toLowerCase();
    const filtered = all.filter((item) => {
      if (category !== 'all' && item.cat !== category) return false;
      if (q && !item.search.includes(q)) return false;
      return true;
    });

    if (sortBy === 'price-asc') {
      filtered.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'protein-desc') {
      filtered.sort((a, b) => b.protein - a.protein);
    }
    return filtered;
  }, [category, searchQuery, sortBy]);

  return (
    <div className="bg-[#fff8f3] text-[#3a1e1e] relative z-10">
      {/* Main Storefront Section */}
      <section id="shop-catalog" className="max-w-[1260px] mx-auto px-5 sm:px-8 py-16 md:py-24">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-sm font-bold text-[#d55575] mb-2">
              متجر نيبو! المصري · جميع الأسعار شاملة الضريبة بالجنيه المصري
            </p>
            <h2 className="font-ruqaa text-4xl sm:text-5xl md:text-6xl leading-tight text-[#3a1e1e]">
              تشكيلة سناكس البروتين الكاملة
            </h2>
            <p className="mt-3 text-base text-[#3a1e1e]/75 leading-relaxed">
              من ألواح البروتين المقرمشة إلى الكوكيز الطازج وكرات الطاقة والجرانولا ومشروبات البروتين الجاهزة — اختر ما يناسب يومك وتمرينك مع شحن مبرّد مجاني للطلبات فوق{' '}
              <span className="font-bold text-[#3a1e1e] tabular-nums">{formatEGP(FREE_SHIPPING_THRESHOLD_EGP)}</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenBox}
            className="pressable self-start md:self-end inline-flex items-center gap-2.5 px-5 py-3 rounded-full bg-[#3a1e1e] text-[#fff8f3] text-sm font-bold hover:bg-[#522b2b] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>صمّم صندوق الألواح (6 / 12 / 18)</span>
          </button>
        </div>

        {/* Filter Bar + Search + Sort */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 pb-8 mb-8 border-b border-[#3a1e1e]/10">
          {/* Interactive Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0" role="tablist" aria-label="أقسام المنتجات">
            {CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat.id)}
                  className={`pressable px-4 py-2.5 rounded-full text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#3a1e1e] text-[#fff8f3]'
                      : 'bg-[#f5ebe2] text-[#3a1e1e]/80 hover:bg-[#ecdcd0] hover:text-[#3a1e1e]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Search & Sort */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-[#3a1e1e]/45 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن نكهة أو منتج..."
                aria-label="ابحث في منتجات نيبو"
                className="w-full pr-10 pl-4 py-2.5 rounded-full bg-white border border-[#3a1e1e]/15 text-sm text-[#3a1e1e] placeholder:text-[#3a1e1e]/40 focus:outline-none focus:border-[#3a1e1e]"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="ترتيب المنتجات"
              className="px-4 py-2.5 rounded-full bg-white border border-[#3a1e1e]/15 text-sm font-bold text-[#3a1e1e] focus:outline-none focus:border-[#3a1e1e] cursor-pointer"
            >
              <option value="featured">الأكثر طلباً</option>
              <option value="price-asc">السعر: من الأقل للأعلى</option>
              <option value="protein-desc">الأعلى في البروتين</option>
            </select>
          </div>
        </div>

        {/* Product Grid */}
        {items.length === 0 ? (
          <div className="py-16 text-center rounded-3xl border border-[#3a1e1e]/10 bg-white/60">
            <p className="font-ruqaa text-3xl text-[#3a1e1e] mb-2">لم نجد منتجات مطابقة</p>
            <p className="text-sm text-[#3a1e1e]/65 mb-5">جرّب البحث بكلمة أخرى أو تصفح جميع الأقسام.</p>
            <button
              type="button"
              onClick={() => {
                setCategory('all');
                setSearchQuery('');
              }}
              className="pressable px-5 py-2.5 rounded-full bg-[#3a1e1e] text-[#fff8f3] text-sm font-bold cursor-pointer"
            >
              عرض كل المنتجات
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {items.map((item) => {
              if (item.kind === 'extra') {
                const p = item.product;
                const inCartQty = extraCart[p.id] || 0;
                const addedNow = justAddedId === p.id;
                return (
                  <article
                    key={p.id}
                    className="group flex flex-col bg-white rounded-[26px] border border-[#3a1e1e]/10 overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(58,30,30,0.08)]"
                  >
                    {/* Image Frame (4:3) */}
                    <button
                      type="button"
                      onClick={() => onInspectExtra(p)}
                      className="relative aspect-[4/3] w-full overflow-hidden text-right cursor-pointer"
                      style={{ backgroundColor: p.bgTint }}
                    >
                      {p.isBundleFoil ? (
                        <div className="w-full h-full flex items-center justify-center gap-1 px-6 py-5">
                          {[0, 1, 2, 3, 4].map((idx) => (
                            <span
                              key={idx}
                              className={`foil f${idx} h-40 sm:h-44 transition-transform duration-300 group-hover:scale-105`}
                              style={{
                                transform: `rotate(${[-10, -5, 0, 5, 10][idx]}deg) translateY(${idx === 2 ? -8 : Math.abs(idx - 2) * 4}px)`,
                              }}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                      ) : (
                        <img
                          src={p.image}
                          alt={p.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      )}
                      {inCartQty > 0 && (
                        <span className="absolute top-3.5 left-3.5 px-2.5 py-1 rounded-full bg-[#3a1e1e] text-[#fff8f3] text-xs font-bold tabular-nums">
                          في السلة: {inCartQty}
                        </span>
                      )}
                    </button>

                    {/* Content */}
                    <div className="flex flex-col flex-1 p-5 sm:p-6">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#3a1e1e]/55 mb-1.5">
                        <span>{p.categoryLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{p.proteinGrams} جم بروتين</span>
                        <span aria-hidden="true">·</span>
                        <span>{p.weight}</span>
                      </div>

                      <h3 className="font-ruqaa text-2xl text-[#3a1e1e] leading-snug mb-1.5">
                        <button
                          type="button"
                          onClick={() => onInspectExtra(p)}
                          className="text-right hover:text-[#d55575] transition-colors cursor-pointer"
                        >
                          {p.name}
                        </button>
                      </h3>

                      <p className="text-sm text-[#3a1e1e]/70 leading-relaxed mb-5 flex-1">
                        {p.subtitle}
                      </p>

                      {/* Price & CTA baseline */}
                      <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#3a1e1e]/8">
                        <div className="flex items-baseline gap-2">
                          <span className="text-lg font-extrabold text-[#3a1e1e] tabular-nums">
                            {formatEGP(p.priceEgp)}
                          </span>
                          {p.compareAtEgp && (
                            <span className="text-xs font-medium text-[#3a1e1e]/45 line-through tabular-nums">
                              {formatEGP(p.compareAtEgp)}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onInspectExtra(p)}
                            className="text-xs font-bold text-[#3a1e1e]/65 hover:text-[#3a1e1e] underline underline-offset-4 px-2 py-2 cursor-pointer whitespace-nowrap"
                          >
                            التفاصيل
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onAddExtra(p);
                              triggerAddedFeedback(p.id);
                            }}
                            className={`pressable inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer ${
                              addedNow
                                ? 'bg-[#d55575] text-[#fff8f3]'
                                : 'bg-[#3a1e1e] text-[#fff8f3] hover:bg-[#522b2b]'
                            }`}
                          >
                            {addedNow ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>أُضيف</span>
                              </>
                            ) : (
                              <>
                                <Plus className="w-3.5 h-3.5" />
                                <span>أضف للسلة</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              }

              // Signature Nibbo! Protein Bar card
              const f = item.flavour;
              const inBoxQty = boxCounts[f.id] || 0;
              const addedNow = justAddedId === item.id;
              return (
                <article
                  key={item.id}
                  className="group flex flex-col bg-white rounded-[26px] border border-[#3a1e1e]/10 overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(58,30,30,0.08)]"
                >
                  <button
                    type="button"
                    onClick={() => onInspectFlavour(f)}
                    className="relative aspect-[4/3] w-full flex items-center justify-center p-5 overflow-hidden cursor-pointer"
                    style={{ backgroundColor: f.bg }}
                  >
                    <img
                      src={f.burstUrl}
                      alt={f.alt}
                      referrerPolicy="no-referrer"
                      className="h-full w-auto object-contain transition-transform duration-500 group-hover:scale-105"
                    />
                    {inBoxQty > 0 && (
                      <span className="absolute top-3.5 left-3.5 px-2.5 py-1 rounded-full bg-[#3a1e1e] text-[#fff8f3] text-xs font-bold tabular-nums">
                        في الصندوق: {inBoxQty}
                      </span>
                    )}
                    {f.soldOut && (
                      <span className="absolute top-3.5 right-3.5 px-3 py-1 rounded-full bg-[#3a1e1e] text-[#fff8f3] text-xs font-bold">
                        نفذت الكمية
                      </span>
                    )}
                  </button>

                  <div className="flex flex-col flex-1 p-5 sm:p-6">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#3a1e1e]/55 mb-1.5">
                      <span>ألواح البروتين</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{f.proteinGrams} جم بروتين</span>
                      <span aria-hidden="true">·</span>
                      <span>{f.weight}</span>
                    </div>

                    <h3 className="font-ruqaa text-2xl text-[#3a1e1e] leading-snug mb-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectHeroFlavour(f.id);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="text-right hover:text-[#d55575] transition-colors cursor-pointer"
                      >
                        لوح {f.name}
                      </button>
                    </h3>

                    <p className="text-sm text-[#3a1e1e]/70 leading-relaxed mb-5 flex-1">
                      {f.coat} — {f.description}
                    </p>

                    <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#3a1e1e]/8">
                      <span className="text-lg font-extrabold text-[#3a1e1e] tabular-nums">
                        {formatEGP(f.priceEgp)}
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onInspectFlavour(f)}
                          className="text-xs font-bold text-[#3a1e1e]/65 hover:text-[#3a1e1e] underline underline-offset-4 px-2 py-2 cursor-pointer whitespace-nowrap"
                        >
                          المكونات
                        </button>
                        {f.soldOut ? (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectHeroFlavour(f.alternativeId ?? 1);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="pressable px-4 py-2.5 rounded-full bg-[#f5ebe2] text-[#3a1e1e] text-xs font-bold hover:bg-[#ead8cb] cursor-pointer whitespace-nowrap"
                          >
                            جرّب لوز محمص ←
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              onAddBar(f.id, e);
                              triggerAddedFeedback(item.id);
                            }}
                            className={`pressable inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer ${
                              addedNow
                                ? 'bg-[#d55575] text-[#fff8f3]'
                                : 'bg-[#3a1e1e] text-[#fff8f3] hover:bg-[#522b2b]'
                            }`}
                          >
                            {addedNow ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>في الصندوق</span>
                              </>
                            ) : (
                              <>
                                <Plus className="w-3.5 h-3.5" />
                                <span>أضف للصندوق</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Payment & Delivery Guarantees Strip */}
        <div className="mt-16 pt-12 border-t border-[#3a1e1e]/10 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-2xl bg-[#f7bdcb]/45 flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5 text-[#3a1e1e]" />
            </div>
            <div>
              <h3 className="font-ruqaa text-2xl text-[#3a1e1e] mb-1">دفع مصري مريح ومتنوع</h3>
              <p className="text-sm text-[#3a1e1e]/70 leading-relaxed">
                ندعم إنستا باي، فودافون وأورنج واتصالات كاش، بطاقات ميزة وفيزا، تقسيط فاليو بدون فوائد، والدفع عند الاستلام.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-2xl bg-[#f6d38a]/50 flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5 text-[#3a1e1e]" />
            </div>
            <div>
              <h3 className="font-ruqaa text-2xl text-[#3a1e1e] mb-1">توصيل مبرّد لباب بيتك</h3>
              <p className="text-sm text-[#3a1e1e]/70 leading-relaxed">
                فترتان صباحية ومسائية في القاهرة والجيزة والمحافظات — وتوصيل مجاني تماماً للطلبات فوق {formatEGP(FREE_SHIPPING_THRESHOLD_EGP)}.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-2xl bg-[#d9b8e8]/45 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-[#3a1e1e]" />
            </div>
            <div>
              <h3 className="font-ruqaa text-2xl text-[#3a1e1e] mb-1">قرمشة طازجة وبروتين حقيقي</h3>
              <p className="text-sm text-[#3a1e1e]/70 leading-relaxed">
                فاكهة طبيعية مجففة بالتبريد و18 إلى 28 جم بروتين لكل منتج بدون سكريات مكررة أو مواد حافظة.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Our Story Section */}
      <section id="our-story" className="border-t border-[#3a1e1e]/10 bg-[#f7efe8]">
        <div className="max-w-[1260px] mx-auto px-5 sm:px-8 py-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Pink conic ray brand card */}
          <div className="lg:col-span-5">
            <div className="story-rays rounded-[32px] p-8 sm:p-10 text-center overflow-hidden relative shadow-[0_18px_40px_rgba(213,85,117,0.22)]">
              <span className="font-ruqaa text-5xl sm:text-6xl text-[#fff8f3] block nibbo-logo mb-6">
                نيبو!
              </span>
              <div className="flex items-end justify-center gap-2 pt-2">
                <span className="foil f1 h-40 sm:h-48 -rotate-12 translate-y-2" aria-hidden="true" />
                <span className="foil f0 h-44 sm:h-52 -translate-y-2 z-10" aria-hidden="true" />
                <span className="foil f2 h-40 sm:h-48 rotate-12 translate-y-2" aria-hidden="true" />
              </div>
            </div>
          </div>

          {/* Story prose */}
          <div className="lg:col-span-7">
            <p className="text-sm font-bold text-[#d55575] mb-2">حكاية المطبخ · مخبوزة يدوياً بحب</p>
            <h2 className="font-ruqaa text-4xl sm:text-5xl text-[#3a1e1e] mb-6">
              شريكان.. وفرن واحد!
            </h2>
            <div className="space-y-4 text-base text-[#3a1e1e]/80 leading-relaxed max-w-xl">
              <p>
                بدأت قصة <strong className="text-[#3a1e1e]">نيبو!</strong> من سخط بسيط: لماذا يكون طعم ألواح البروتين دائماً مثل الطباشير؟ في مطبخ صغير، قرر «آدم وريمي» تجربة كبس الشوفان المحمص والفواكه المجففة بالتبريد مع تغطية شوكولاتة وزبادي طبيعي تمنحك صوت قرمشة حقيقية في كل قطمة.
              </p>
              <p>
                بعد أكثر من مائة دفعة تجريبية، وُلدت وصفتنا الأولى «فراولة وكاكاو» التي أصبحت الأكثر طلباً منذ اليوم الأول — ثم توسع المطبخ ليضم الكوكيز الطازج، وكرات زبدة الفول السوداني، والويفر، والجرانولا لتجعل روتينك الصحي أشهى جزء في يومك.
              </p>
              <p>
                نستخدم مكونات شفافة وواضحة تماماً، ونُغلّف كل طلب بعناية ليصلك مبرّداً مع إمكانية إضافة بطاقة إهداء بخط اليد لمن تحب.
              </p>
            </div>
            <div className="mt-7 flex flex-wrap items-center justify-between gap-4 max-w-xl">
              <span className="font-ruqaa text-3xl text-[#d55575]">آدم وريمي</span>
              <button
                type="button"
                onClick={onOpenBox}
                className="pressable inline-flex items-center gap-2 px-5 py-2.5 rounded-full border-2 border-[#3a1e1e] text-[#3a1e1e] text-sm font-bold hover:bg-[#3a1e1e] hover:text-[#fff8f3] cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>كوّن صندوقك الآن</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Editorial Footer */}
      <footer className="border-t border-[#3a1e1e]/10 bg-[#fff8f3]">
        <div className="max-w-[1260px] mx-auto px-5 sm:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#3a1e1e]/65">
          <div className="flex items-center gap-3">
            <span className="font-ruqaa text-2xl text-[#3a1e1e]">نيبو!</span>
            <span aria-hidden="true">·</span>
            <span>معاينة متجر محلية — لا يتم خصم أي مبالغ أو إرسال طلبات فعلية</span>
          </div>
          <div className="flex items-center gap-5 font-bold">
            <a href="#top-hero" className="hover:text-[#3a1e1e] transition-colors">
              النكهات
            </a>
            <a href="#shop-catalog" className="hover:text-[#3a1e1e] transition-colors">
              المتجر
            </a>
            <a href="#our-story" className="hover:text-[#3a1e1e] transition-colors">
              قصتنا
            </a>
            <button
              type="button"
              onClick={onOpenBox}
              className="hover:text-[#3a1e1e] transition-colors cursor-pointer"
            >
              صندوقي وسلتي
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
