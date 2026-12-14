export interface Flavour {
  id: number;
  slug: string;
  name: string;
  line1: string;
  line2: string;
  priceEgp: number;
  coat: string;
  bg: string;
  centreU: number;
  proteinGrams: number;
  calories: number;
  weight: string;
  description: string;
  ingredients: string;
  contains: string;
  mayContain: string;
  burstUrl: string;
  alt: string;
  bestSeller?: boolean;
  soldOut?: boolean;
  alternativeId?: number;
}

export interface ExtraProduct {
  id: string;
  name: string;
  subtitle: string;
  category: 'bites' | 'shakes' | 'bundles';
  categoryLabel: string;
  priceEgp: number;
  compareAtEgp?: number;
  proteinGrams: number;
  weight: string;
  calories: number;
  bgTint: string;
  image?: string;
  isBundleFoil?: boolean;
  badge?: string;
  description: string;
  ingredients: string;
  contains: string;
  mayContain: string;
}

export interface DeliveryStop {
  id: number;
  name: string;
  phone: string;
  governorate: string;
  address: string;
}

export interface DeliveryWindow {
  id: 'morning' | 'evening';
  name: string;
  hours: string;
  priceEgp: number;
  desc: string;
}

export type PaymentMethodId = 'instapay' | 'wallet' | 'card' | 'cod' | 'valu';

export interface PaymentMethod {
  id: PaymentMethodId;
  name: string;
  shortName: string;
  subtitle: string;
  feeEgp: number;
  badge?: string;
}

export const PACK_SHEET_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261213_152100_5e900094-34c0-4c7e-9c0e-f1f97da7fdde.png&w=1600&q=85';

export const FREE_SHIPPING_THRESHOLD_EGP = 600;
export const BOX_SIZES = [6, 12, 18] as const;
export type BoxSize = (typeof BOX_SIZES)[number];

export const FLAVOURS: Flavour[] = [
  {
    id: 0,
    slug: 'strawberry-cocoa',
    name: 'فراولة وكاكاو',
    line1: 'فراولة',
    line2: 'وكاكاو',
    priceEgp: 75,
    coat: 'تغطية زبادي وردي طبيعي',
    bg: '#f7bdcb',
    centreU: 753,
    proteinGrams: 20,
    calories: 198,
    weight: '45 جم',
    bestSeller: true,
    description:
      'قطع فراولة مجففة بالتبريد ممزوجة داخل لوح كاكاو مقرمش ومغطى بطبقة زبادي وردي غنية. 20 جم بروتين نباتي نقي.',
    ingredients:
      'مزيج بروتين نباتي (بازلاء، أرز بني)، تغطية زبادي وردي (زبدة كاكاو، حليب بودرة، مسحوق شمندر طبيعي)، حبيبات كاكاو خام محمصة 9%، فراولة مجففة بالتبريد 6%، ألياف الهندباء، نكهة فانيليا طبيعية، ملح بحري.',
    contains: 'الحليب، الصويا',
    mayContain: 'الفول السوداني، المكسرات',
    burstUrl:
      'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261213_152057_d873c6c0-3b67-489b-841c-9c889f0cfb91.png&w=1400&q=85',
    alt: 'لوح بروتين فراولة وكاكاو مقسوم نصفين في الهواء مع رذاذ صوص الفراولة وقطع الفاكهة المتطايرة',
  },
  {
    id: 1,
    slug: 'toasted-almond',
    name: 'لوز محمص',
    line1: 'لوز',
    line2: 'محمص',
    priceEgp: 75,
    coat: 'تغطية شوكولاتة بالحليب',
    bg: '#e8c2a6',
    centreU: 769,
    proteinGrams: 20,
    calories: 212,
    weight: '45 جم',
    description:
      'لوز محمص على نار هادئة مع قلب ناعم من زبدة اللوز داخل لوح كاكاو مقرمش مغموس في شوكولاتة بالحليب. 20 جم بروتين.',
    ingredients:
      'بروتين مصل اللبن المعزول، شوكولاتة بالحليب خالية من السكر المضاف 22%، لوز محمص مقرمش 14%، زبدة لوز طبيعية 10%، ألياف ذائبة، مسحوق كاكاو هولندي، ليسيثين دوار الشمس، رشة ملح بحري.',
    contains: 'اللوز، الحليب، الصويا',
    mayContain: 'الفول السوداني، مكسرات أخرى',
    burstUrl:
      'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261213_152218_b38d3ab7-7a66-49e6-a39b-1b8f3e3576ac.png&w=1400&q=85',
    alt: 'لوح بروتين لوز محمص مقسوم نصفين مع رذاذ شوكولاتة وزبدة لوز وحبات لوز محمصة متطايرة',
  },
  {
    id: 2,
    slug: 'blueberry-oat',
    name: 'توت أزرق وشوفان',
    line1: 'توت أزرق',
    line2: 'وشوفان',
    priceEgp: 70,
    coat: 'تغطية زبادي التوت الليلكي',
    bg: '#d9b8e8',
    centreU: 741,
    proteinGrams: 18,
    calories: 192,
    weight: '45 جم',
    description:
      'شوفان محمص وحبات توت أزرق كاملة مخبوزة بنعومة تحت طبقة كريمية من زبادي التوت الليلكي. 18 جم بروتين.',
    ingredients:
      'شوفان كامل الحبة محمص 18%، بروتين الحليب المعزول، تغطية زبادي التوت (زبدة كاكاو، زبادي مجفف، خلاصة التوت الأزرق)، توت أزرق بري مجفف 8%، عسل زهور طبيعي، قرفة سيلانية.',
    contains: 'الشوفان، الحليب',
    mayContain: 'الصويا، المكسرات',
    burstUrl:
      'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261213_152220_3a7d4a0b-943e-48dc-8494-1dcbef33688e.png&w=1400&q=85',
    alt: 'لوح بروتين توت أزرق وشوفان مكسور نصفين مع رذاذ زبادي التوت وحبات توت أزرق متطايرة',
  },
  {
    id: 3,
    slug: 'honey-vanilla',
    name: 'عسل وفانيليا',
    line1: 'عسل',
    line2: 'وفانيليا',
    priceEgp: 75,
    coat: 'تغطية شوكولاتة بيضاء ذهبية',
    bg: '#f6d38a',
    centreU: 769,
    proteinGrams: 20,
    calories: 205,
    weight: '45 جم',
    description:
      'قلب نوجا فانيليا ناعم محلى بعسل الزهور البري، مغموس في طبقة شوكولاتة بيضاء ذهبية ناعمة. 20 جم بروتين.',
    ingredients:
      'بروتين مصل اللبن والحليب، شوكولاتة بيضاء مكرملة 21%، عسل زهور بري طبيعي 9%، بياض بيض مخفوق للنوجا، بذور فانيليا مدغشقر طبيعية، ألياف بريبايوتك، ملح بحري.',
    contains: 'الحليب، الصويا، البيض',
    mayContain: 'المكسرات، الفول السوداني',
    burstUrl:
      'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261213_152222_9193f8ad-c6e4-4ba0-9edd-40396148bdfd.png&w=1400&q=85',
    alt: 'لوح بروتين عسل وفانيليا مقسوم نصفين مع خيوط عسل ذهبي وقرون فانيليا متطايرة',
  },
  {
    id: 4,
    slug: 'cookie-dough',
    name: 'كوكي دو',
    line1: 'كوكي',
    line2: 'دو',
    priceEgp: 85,
    coat: 'تغطية كاكاو داكن فاخر',
    bg: '#b8ccf0',
    centreU: 761,
    proteinGrams: 20,
    calories: 215,
    weight: '45 جم',
    soldOut: true,
    alternativeId: 1,
    description:
      'عجينة كوكيز غنية برقائق الشوكولاتة الداكنة داخل تغطية كاكاو داكن مع تموجات كريمة الفانيليا. 20 جم بروتين.',
    ingredients:
      'مزيج بروتين الحليب، تغطية شوكولاتة داكنة 70% كاكاو، رقائق شوكولاتة داكنة 11%، دقيق قمح كامل محمص، كريمة فانيليا طبيعية، ألياف ذائبة، زبدة طبيعية.',
    contains: 'الجلوتين، الحليب، الصويا',
    mayContain: 'المكسرات، الفول السوداني',
    burstUrl:
      'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261213_152224_b85ee631-9a6f-447e-b93a-42fee6e8cd77.png&w=1400&q=85',
    alt: 'لوح بروتين كوكي دو مكسور نصفين مع رقائق شوكولاتة داكنة وكريمة فانيليا متطايرة',
  },
];

export const EXTRA_PRODUCTS: ExtraProduct[] = [
  {
    id: 'cookie-choco',
    name: 'كوكيز بروتين دبل شوكولاتة',
    subtitle: 'مخبوز طازج بقلب شوكولاتة داكنة ذائبة',
    category: 'bites',
    categoryLabel: 'كوكيز وكرات البروتين',
    priceEgp: 65,
    proteinGrams: 18,
    weight: '60 جم',
    calories: 230,
    bgTint: '#f4e6e2',
    image: '/src/assets/images/protein_cookie_choco_1797207093779.jpg',
    badge: 'طازج يومياً',
    description:
      'كوكيز طرية من الداخل ومقرمشة من الأطراف بقطع شوكولاتة بلجيكية داكنة ورشة ملح بحري، مثالية بعد التمرين أو مع القهوة.',
    ingredients:
      'دقيق شوفان، بروتين مصل اللبن المعزول، قطع شوكولاتة داكنة 70%، كاكاو خام هولندي، زبدة لوز، بيض، ألياف جذور الهندباء، ملح بحري.',
    contains: 'الحليب، البيض، اللوز',
    mayContain: 'الفول السوداني، الصويا',
  },
  {
    id: 'bites-peanut',
    name: 'كرات بروتين زبدة الفول السوداني',
    subtitle: '8 كرات طاقة بالكاكاو والفول السوداني المحمص',
    category: 'bites',
    categoryLabel: 'كوكيز وكرات البروتين',
    priceEgp: 95,
    proteinGrams: 22,
    weight: '90 جم (8 قطع)',
    calories: 265,
    bgTint: '#f3e3d3',
    image: '/src/assets/images/protein_bites_peanut_1797207097956.jpg',
    badge: 'الأعلى بروتين',
    description:
      'عبوة سناك سريعة تحتوي على 8 كرات غنية بالتمر الطبيعي وزبدة الفول السوداني المحمصة والشوفان مع خطوط زبدة فول سوداني ذهبية.',
    ingredients:
      'فول سوداني محمص 34%، تمر سكري طبيعي، بروتين بازلاء عضوي، شوفان كامل، حبيبات كاكاو خام، رشة ملح بحري.',
    contains: 'الفول السوداني، الشوفان',
    mayContain: 'المكسرات، السمسم',
  },
  {
    id: 'wafer-hazelnut',
    name: 'ويفر بروتين مقرمش بالبندق',
    subtitle: 'طبقات ويفر هشة بكريمة البندق والشوكولاتة',
    category: 'bites',
    categoryLabel: 'كوكيز وكرات البروتين',
    priceEgp: 60,
    proteinGrams: 15,
    weight: '45 جم',
    calories: 195,
    bgTint: '#efe4d7',
    image: '/src/assets/images/protein_wafer_hazelnut_1797207094519.jpg',
    description:
      'قرمشة خفيفة بطبقات ويفر رقيقة محشوة بكريمة البندق المحمص الغنية بالبروتين ومغطاة بطبقة شوكولاتة داكنة ناعمة.',
    ingredients:
      'بروتين الحليب، كريمة بندق محمص 24%، شوكولاتة داكنة بدون سكر مضاف، رقائق ويفر قمح كامل، زيت جوز هند بكر، فانيليا.',
    contains: 'البندق، الحليب، الجلوتين',
    mayContain: 'الصويا، مكسرات أخرى',
  },
  {
    id: 'granola-berry',
    name: 'جرانولا بروتين بالتوت والشوفان',
    subtitle: 'شوفان محمص بالعسل مع توت أزرق وتوت بري ولوز',
    category: 'shakes',
    categoryLabel: 'جرانولا ومشروبات',
    priceEgp: 195,
    proteinGrams: 28,
    weight: '350 جم',
    calories: 380,
    bgTint: '#ece2f2',
    image: '/src/assets/images/protein_granola_berry_1797207096305.jpg',
    badge: 'فطار متكامل',
    description:
      'كتل شوفان ذهبية مقرمشة مخبوزة بعسل الزهور وبروتين الصويا المقرمش مع شرائح اللوز وحبات التوت الأزرق والتوت البري المجفف.',
    ingredients:
      'شوفان كامل 48%، كريسبي بروتين نباتي، عسل زهور طبيعي، توت أزرق وتوت بري مجفف بالتبريد 10%، شرائح لوز محمص، بذور شيا، قرفة.',
    contains: 'الشوفان، اللوز، الصويا',
    mayContain: 'الحليب، السمسم',
  },
  {
    id: 'shake-vanilla',
    name: 'شيك بروتين مثلج بالعسل والفانيليا',
    subtitle: 'مشروب بروتين جاهز للشرب — ناعم ومنعش',
    category: 'shakes',
    categoryLabel: 'جرانولا ومشروبات',
    priceEgp: 80,
    proteinGrams: 25,
    weight: '330 مل',
    calories: 170,
    bgTint: '#f7edd2',
    image: '/src/assets/images/protein_shake_vanilla_1797207097154.jpg',
    badge: '25 جم بروتين',
    description:
      'مشروب بروتين فائق النعومة محضر بحليب خالي من اللاكتوز وخلاصة فانيليا مدغشقر ولمسة عسل طبيعي. يُقدم بارداً للانتعاش الفوري.',
    ingredients:
      'حليب مصفّى خالي من اللاكتوز، بروتين حليب معزول، عسل أبيض طبيعي، خلاصة فانيليا مدغشقر، مثبتات نباتية طبيعية، فيتامين د3.',
    contains: 'الحليب (خالي من اللاكتوز)',
    mayContain: 'الصويا',
  },
  {
    id: 'bundle-taster',
    name: 'باقة التذوق العائلية (12 لوح)',
    subtitle: 'تشكيلة كاملة من نكهات نيبو! بخصم فوري 10%',
    category: 'bundles',
    categoryLabel: 'باقات التوفير',
    priceEgp: 810,
    compareAtEgp: 900,
    proteinGrams: 20,
    weight: '12 × 45 جم',
    calories: 202,
    bgTint: '#f9e1e8',
    isBundleFoil: true,
    badge: 'وفّر 90 ج.م',
    description:
      'صندوق جاهز ومنسّق يضم 3 ألواح من كل نكهة متوفرة (فراولة وكاكاو، لوز محمص، توت أزرق وشوفان، عسل وفانيليا) مثالي للبيت أو المكتب أو الجيم.',
    ingredients:
      'تشكيلة متوازنة من ألواح نيبو! الأربعة المتوفرة — 12 لوحاً طازجاً مغلفاً بإحكام للحفاظ على القرمشة.',
    contains: 'الحليب، اللوز، الشوفان، الصويا، البيض',
    mayContain: 'الفول السوداني، المكسرات',
  },
];

export const EGYPT_STOPS: DeliveryStop[] = [
  {
    id: 0,
    name: 'تالي شريف',
    phone: '01012345678',
    governorate: 'القاهرة',
    address: 'الزمالك، 6 شارع البرازيل، شقة 12',
  },
  {
    id: 1,
    name: 'نيكو كريم',
    phone: '01123456789',
    governorate: 'القاهرة الجديدة',
    address: 'التجمع الخامس، الحي الثالث، فيلا 21',
  },
  {
    id: 2,
    name: 'أُما طارق',
    phone: '01234567890',
    governorate: 'الجيزة',
    address: 'الشيخ زايد، كمبوند الياسمين، مبنى 9',
  },
];

export const EGYPT_GOVERNORATES = [
  'القاهرة',
  'القاهرة الجديدة',
  'الجيزة',
  'الإسكندرية',
  'المنصورة',
  'طنطا',
  'بورسعيد',
  'الغردقة',
];

export const DELIVERY_WINDOWS: DeliveryWindow[] = [
  {
    id: 'morning',
    name: 'مندوب صباحي مبرّد',
    hours: '10:00 ص – 1:00 م',
    priceEgp: 45,
    desc: 'توصيل مبرّد يحفظ طبقة الشوكولاتة والزبادي طازجة',
  },
  {
    id: 'evening',
    name: 'مندوب مسائي سريع',
    hours: '5:00 م – 8:00 م',
    priceEgp: 65,
    desc: 'أسرع توصيل لباب البيت أو الجيم في نفس المساء',
  },
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: 'instapay',
    name: 'إنستا باي (InstaPay)',
    shortName: 'إنستا باي',
    subtitle: 'تحويل فوري بالجنيه المصري بدون أي رسوم إضافية',
    feeEgp: 0,
    badge: 'الأسرع في مصر',
  },
  {
    id: 'wallet',
    name: 'المحافظ الإلكترونية (فودافون / أورنج / اتصالات كاش)',
    shortName: 'محفظة إلكترونية',
    subtitle: 'ادفع برقم محفظتك المصرية خلال ثوانٍ',
    feeEgp: 0,
  },
  {
    id: 'card',
    name: 'بطاقة بنكية أو ميزة (Visa / Mastercard / Meeza)',
    shortName: 'بطاقة بنكية / ميزة',
    subtitle: 'يدعم جميع بطاقات البنوك المصرية وبطاقة ميزة المحلية',
    feeEgp: 0,
  },
  {
    id: 'cod',
    name: 'الدفع عند الاستلام (كاش أو فيزا مع المندوب)',
    shortName: 'عند الاستلام',
    subtitle: 'ادفع عند باب البيت — رسوم 15 ج.م (مجانية فوق 600 ج.م)',
    feeEgp: 15,
  },
  {
    id: 'valu',
    name: 'تقسيط بدون فوائد (فاليو / سيمبل)',
    shortName: 'تقسيط 3 دفعات',
    subtitle: 'قسّم قيمة طلبك على 3 دفعات متساوية بالجنيه المصري',
    feeEgp: 0,
    badge: '0% فوائد',
  },
];

export function formatEGP(amount: number): string {
  return `${Math.round(amount).toLocaleString('en-US')} ج.م`;
}

export function getDeliveryDays(now: Date = new Date()) {
  const days: { id: number; date: Date; label: string; shortLabel: string; isTomorrow: boolean }[] = [];
  const formatter = new Intl.DateTimeFormat('ar-EG', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });
  for (let i = 1; i <= 3; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    d.setHours(12, 0, 0, 0);
    days.push({
      id: i - 1,
      date: d,
      label: i === 1 ? `غداً · ${formatter.format(d)}` : formatter.format(d),
      shortLabel: i === 1 ? 'غداً' : new Intl.DateTimeFormat('ar-EG', { weekday: 'short', day: 'numeric' }).format(d),
      isTomorrow: i === 1,
    });
  }
  return days;
}

export function isTomorrowMorningClosed(now: Date = new Date()): boolean {
  return now.getHours() >= 14;
}
