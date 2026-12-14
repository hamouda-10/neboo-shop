import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BOX_SIZES,
  BoxSize,
  DELIVERY_WINDOWS,
  EGYPT_STOPS,
  EXTRA_PRODUCTS,
  FLAVOURS,
  FREE_SHIPPING_THRESHOLD_EGP,
  PAYMENT_METHODS,
  PaymentMethodId,
  isTomorrowMorningClosed,
} from '../data/catalog';

export interface UndoEntry {
  slots: (number | null)[];
  label: string;
}

export interface CustomAddress {
  name: string;
  phone: string;
  governorate: string;
  address: string;
}

export interface PaymentDetails {
  walletProvider: 'vodafone' | 'orange' | 'etisalat';
  walletNumber: string;
  instapayHandle: string;
  cardName: string;
  cardLast4: string;
  valuPhone: string;
}

export interface PersistedShopState {
  slots: (number | null)[];
  extraCart: Record<string, number>;
  noteText: string;
  noteCover: number;
  selectedStop: number; // 0, 1, 2, or -1 for custom
  customAddress: CustomAddress;
  deliveryDay: number; // 0, 1, 2
  deliveryWindow: 'morning' | 'evening';
  paymentMethod: PaymentMethodId;
  paymentDetails: PaymentDetails;
  promoCode: string;
}

const STORAGE_KEY = 'nibbo_ar_shop_v1';

const AVAILABLE_FLAVOUR_IDS = FLAVOURS.filter((f) => !f.soldOut).map((f) => f.id);

function defaultState(): PersistedShopState {
  const closed = isTomorrowMorningClosed();
  return {
    slots: Array<number | null>(6).fill(null),
    extraCart: {},
    noteText: '',
    noteCover: 0,
    selectedStop: 0,
    customAddress: {
      name: '',
      phone: '',
      governorate: 'القاهرة',
      address: '',
    },
    deliveryDay: 0,
    deliveryWindow: closed ? 'evening' : 'morning',
    paymentMethod: 'instapay',
    paymentDetails: {
      walletProvider: 'vodafone',
      walletNumber: '',
      instapayHandle: '',
      cardName: '',
      cardLast4: '',
      valuPhone: '',
    },
    promoCode: '',
  };
}

function loadState(): PersistedShopState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedShopState>;
    const base = defaultState();
    const slots = Array.isArray(parsed.slots) && [6, 12, 18].includes(parsed.slots.length)
      ? parsed.slots.map((v) => (typeof v === 'number' && v >= 0 && v < FLAVOURS.length ? v : null))
      : base.slots;
    return {
      ...base,
      ...parsed,
      slots,
      extraCart: parsed.extraCart && typeof parsed.extraCart === 'object' ? parsed.extraCart : {},
      customAddress: { ...base.customAddress, ...(parsed.customAddress || {}) },
      paymentDetails: { ...base.paymentDetails, ...(parsed.paymentDetails || {}) },
    };
  } catch {
    return defaultState();
  }
}

export function useShopState() {
  const [state, setState] = useState<PersistedShopState>(loadState);
  const [undoStack, setUndoStack] = useState<UndoEntry[]>([]);
  const [noteUndo, setNoteUndo] = useState<string | null>(null);
  const [newSlotIndices, setNewSlotIndices] = useState<number[]>([]);
  const [nowTick, setNowTick] = useState(() => new Date());

  // Persist locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  // Refresh delivery cutoff every 30s and on tab focus
  useEffect(() => {
    const refresh = () => setNowTick(new Date());
    const id = window.setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  const tomorrowMorningClosed = useMemo(() => isTomorrowMorningClosed(nowTick), [nowTick]);

  // Auto-switch tomorrow morning if closed
  useEffect(() => {
    if (state.deliveryDay === 0 && state.deliveryWindow === 'morning' && tomorrowMorningClosed) {
      setState((prev) => ({ ...prev, deliveryWindow: 'evening' }));
    }
  }, [state.deliveryDay, state.deliveryWindow, tomorrowMorningClosed]);

  const boxSize = state.slots.length as BoxSize;
  const packedCount = useMemo(() => state.slots.filter((s) => s !== null).length, [state.slots]);
  const isBoxFull = packedCount >= boxSize;
  const canGrow = boxSize < 18;

  const extraItemsCount = useMemo(
    () => Object.values(state.extraCart).reduce((acc, qty) => acc + qty, 0),
    [state.extraCart]
  );

  const totalItemsCount = packedCount + extraItemsCount;

  const boxCounts = useMemo(() => {
    const counts: Record<number, number> = {};
    state.slots.forEach((id) => {
      if (id !== null) counts[id] = (counts[id] || 0) + 1;
    });
    return counts;
  }, [state.slots]);

  const boxSubtotalEgp = useMemo(() => {
    return state.slots.reduce<number>((sum, id) => {
      if (id === null) return sum;
      return sum + (FLAVOURS[id]?.priceEgp ?? 0);
    }, 0);
  }, [state.slots]);

  const extraSubtotalEgp = useMemo(() => {
    return Object.entries(state.extraCart).reduce<number>((sum, [id, qty]) => {
      const prod = EXTRA_PRODUCTS.find((p) => p.id === id);
      return sum + (prod ? prod.priceEgp * qty : 0);
    }, 0);
  }, [state.extraCart]);

  const merchandiseSubtotalEgp = boxSubtotalEgp + extraSubtotalEgp;

  const promoDiscountEgp = useMemo(() => {
    const code = state.promoCode.trim().toUpperCase();
    if (code === 'NIBBO10' && merchandiseSubtotalEgp > 0) {
      return Math.round(merchandiseSubtotalEgp * 0.1);
    }
    return 0;
  }, [state.promoCode, merchandiseSubtotalEgp]);

  const discountedMerchandiseEgp = Math.max(0, merchandiseSubtotalEgp - promoDiscountEgp);

  const selectedWindowObj =
    DELIVERY_WINDOWS.find((w) => w.id === state.deliveryWindow) ?? DELIVERY_WINDOWS[0];
  const qualifiesFreeShipping = discountedMerchandiseEgp >= FREE_SHIPPING_THRESHOLD_EGP;
  const deliveryFeeEgp = totalItemsCount === 0 ? 0 : qualifiesFreeShipping ? 0 : selectedWindowObj.priceEgp;

  const selectedPaymentObj =
    PAYMENT_METHODS.find((m) => m.id === state.paymentMethod) ?? PAYMENT_METHODS[0];
  const paymentFeeEgp =
    totalItemsCount === 0
      ? 0
      : state.paymentMethod === 'cod' && qualifiesFreeShipping
        ? 0
        : selectedPaymentObj.feeEgp;

  const grandTotalEgp = discountedMerchandiseEgp + deliveryFeeEgp + paymentFeeEgp;

  const pushUndo = useCallback((prevSlots: (number | null)[], label: string) => {
    setUndoStack((stack) => [...stack.slice(-31), { slots: [...prevSlots], label }]);
  }, []);

  const addBars = useCallback(
    (flavourId: number, qty: number): { ok: boolean; grewTo?: BoxSize; nowFull: boolean; label: string } => {
      const flavour = FLAVOURS[flavourId];
      if (!flavour || flavour.soldOut) {
        return { ok: false, nowFull: false, label: '' };
      }

      let result: { ok: boolean; grewTo?: BoxSize; nowFull: boolean; label: string } = {
        ok: false,
        nowFull: false,
        label: '',
      };

      setState((prev) => {
        const currentPacked = prev.slots.filter((s) => s !== null).length;
        const needed = currentPacked + qty;
        if (needed > 18) {
          result = { ok: false, nowFull: currentPacked >= prev.slots.length, label: '' };
          return prev;
        }

        let nextSlots = [...prev.slots];
        let grewTo: BoxSize | undefined;
        if (needed > nextSlots.length) {
          const targetSize = BOX_SIZES.find((sz) => sz >= needed) ?? 18;
          grewTo = targetSize;
          while (nextSlots.length < targetSize) nextSlots.push(null);
        }

        const addedIndices: number[] = [];
        let remaining = qty;
        for (let i = 0; i < nextSlots.length && remaining > 0; i++) {
          if (nextSlots[i] === null) {
            nextSlots[i] = flavourId;
            addedIndices.push(i);
            remaining--;
          }
        }

        const label = grewTo
          ? `تم الترقية لصندوق ${grewTo} لوح وإضافة ${qty} ${flavour.name}`
          : `تمت إضافة ${qty} ${flavour.name}`;

        pushUndo(prev.slots, label);
        setNewSlotIndices(addedIndices);
        const packedAfter = nextSlots.filter((s) => s !== null).length;
        result = {
          ok: true,
          grewTo,
          nowFull: packedAfter >= nextSlots.length,
          label,
        };
        return { ...prev, slots: nextSlots };
      });

      return result;
    },
    [pushUndo]
  );

  const replaceSlot = useCallback(
    (slotIndex: number, flavourId: number) => {
      const flavour = FLAVOURS[flavourId];
      if (!flavour || flavour.soldOut) return;
      setState((prev) => {
        if (slotIndex < 0 || slotIndex >= prev.slots.length) return prev;
        const nextSlots = [...prev.slots];
        nextSlots[slotIndex] = flavourId;
        pushUndo(prev.slots, `تم الاستبدال بـ ${flavour.name}`);
        setNewSlotIndices([slotIndex]);
        return { ...prev, slots: nextSlots };
      });
    },
    [pushUndo]
  );

  const replaceFlavourWith = useCallback(
    (fromFlavourId: number, toFlavourId: number) => {
      const toFlavour = FLAVOURS[toFlavourId];
      if (!toFlavour || toFlavour.soldOut) return;
      setState((prev) => {
        const idx = prev.slots.lastIndexOf(fromFlavourId);
        if (idx === -1) return prev;
        const nextSlots = [...prev.slots];
        nextSlots[idx] = toFlavourId;
        pushUndo(prev.slots, `تم الاستبدال بـ ${toFlavour.name}`);
        setNewSlotIndices([idx]);
        return { ...prev, slots: nextSlots };
      });
    },
    [pushUndo]
  );

  const removeBar = useCallback(
    (flavourId: number) => {
      const flavour = FLAVOURS[flavourId];
      setState((prev) => {
        const idx = prev.slots.lastIndexOf(flavourId);
        if (idx === -1) return prev;
        const nextSlots = [...prev.slots];
        nextSlots[idx] = null;
        pushUndo(prev.slots, `تمت إزالة ${flavour?.name ?? 'لوح'}`);
        setNewSlotIndices([]);
        return { ...prev, slots: nextSlots };
      });
    },
    [pushUndo]
  );

  const resizeBox = useCallback(
    (targetSize: BoxSize) => {
      setState((prev) => {
        if (prev.slots.length === targetSize) return prev;
        const filled = prev.slots.filter((s): s is number => s !== null);
        const kept = filled.slice(0, targetSize);
        const nextSlots: (number | null)[] = Array<number | null>(targetSize).fill(null);
        kept.forEach((id, i) => {
          nextSlots[i] = id;
        });
        pushUndo(prev.slots, `تم التغيير إلى صندوق ${targetSize} لوح`);
        setNewSlotIndices([]);
        return { ...prev, slots: nextSlots };
      });
    },
    [pushUndo]
  );

  const mixBox = useCallback(() => {
    setState((prev) => {
      const nextSlots = [...prev.slots];
      const emptyIndices = nextSlots
        .map((v, i) => (v === null ? i : -1))
        .filter((i) => i !== -1);

      if (emptyIndices.length > 0) {
        // Fill empty slots least-represented flavour first
        const counts = new Map<number, number>();
        AVAILABLE_FLAVOUR_IDS.forEach((id) => counts.set(id, 0));
        nextSlots.forEach((id) => {
          if (id !== null && counts.has(id)) counts.set(id, (counts.get(id) || 0) + 1);
        });

        emptyIndices.forEach((slotIdx) => {
          let bestId = AVAILABLE_FLAVOUR_IDS[0];
          let minCount = Infinity;
          AVAILABLE_FLAVOUR_IDS.forEach((id) => {
            const c = counts.get(id) || 0;
            if (c < minCount) {
              minCount = c;
              bestId = id;
            }
          });
          nextSlots[slotIdx] = bestId;
          counts.set(bestId, (counts.get(bestId) || 0) + 1);
        });

        pushUndo(prev.slots, 'تمت تعبئة الصندوق بتشكيلة متنوعة');
        setNewSlotIndices(emptyIndices);
        return { ...prev, slots: nextSlots };
      }

      // Already full: remix & change at least one recipe
      const shift = Math.floor(Math.random() * AVAILABLE_FLAVOUR_IDS.length);
      const remixed = nextSlots.map((_, i) => {
        return AVAILABLE_FLAVOUR_IDS[(i + shift) % AVAILABLE_FLAVOUR_IDS.length];
      });
      if (remixed.every((v, i) => v === prev.slots[i])) {
        const last = remixed.length - 1;
        const currIdx = AVAILABLE_FLAVOUR_IDS.indexOf(remixed[last] as number);
        remixed[last] = AVAILABLE_FLAVOUR_IDS[(currIdx + 1) % AVAILABLE_FLAVOUR_IDS.length];
      }
      pushUndo(prev.slots, 'تم إعادة خلط نكهات الصندوق');
      setNewSlotIndices(remixed.map((_, i) => i));
      return { ...prev, slots: remixed };
    });
  }, [pushUndo]);

  const emptyBox = useCallback(() => {
    setState((prev) => {
      const hasAny = prev.slots.some((s) => s !== null);
      if (!hasAny) return prev;
      pushUndo(prev.slots, 'تم تفريغ الصندوق');
      setNewSlotIndices([]);
      return { ...prev, slots: Array<number | null>(prev.slots.length).fill(null) };
    });
  }, [pushUndo]);

  const undoBox = useCallback((): string | null => {
    if (undoStack.length === 0) return null;
    const entry = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setNewSlotIndices([]);
    setState((prev) => ({ ...prev, slots: entry.slots }));
    return entry.label;
  }, [undoStack]);

  // Extra Store Products Cart operations
  const addExtraProduct = useCallback((productId: string, qty = 1) => {
    setState((prev) => {
      const next = { ...prev.extraCart };
      next[productId] = (next[productId] || 0) + qty;
      return { ...prev, extraCart: next };
    });
  }, []);

  const updateExtraQty = useCallback((productId: string, delta: number) => {
    setState((prev) => {
      const next = { ...prev.extraCart };
      const nextQty = (next[productId] || 0) + delta;
      if (nextQty <= 0) {
        delete next[productId];
      } else {
        next[productId] = Math.min(20, nextQty);
      }
      return { ...prev, extraCart: next };
    });
  }, []);

  const clearAllCart = useCallback(() => {
    setState((prev) => ({
      ...prev,
      slots: Array<number | null>(6).fill(null),
      extraCart: {},
      noteText: '',
      promoCode: '',
    }));
    setUndoStack([]);
  }, []);

  // Gift note helpers
  const setNoteText = useCallback((text: string) => {
    const trimmed = text.slice(0, 120);
    setState((prev) => ({ ...prev, noteText: trimmed }));
  }, []);

  const clearNote = useCallback(() => {
    setNoteUndo(state.noteText);
    setState((prev) => ({ ...prev, noteText: '' }));
  }, [state.noteText]);

  const restoreNote = useCallback(() => {
    if (noteUndo !== null) {
      setState((prev) => ({ ...prev, noteText: noteUndo }));
      setNoteUndo(null);
    }
  }, [noteUndo]);

  const setNoteCover = useCallback((cover: number) => {
    setState((prev) => ({ ...prev, noteCover: cover }));
  }, []);

  const setDeliveryDay = useCallback(
    (day: number) => {
      setState((prev) => {
        let win = prev.deliveryWindow;
        if (day === 0 && win === 'morning' && tomorrowMorningClosed) {
          win = 'evening';
        }
        return { ...prev, deliveryDay: day, deliveryWindow: win };
      });
    },
    [tomorrowMorningClosed]
  );

  const setDeliveryWindow = useCallback((win: 'morning' | 'evening') => {
    setState((prev) => ({ ...prev, deliveryWindow: win }));
  }, []);

  const setSelectedStop = useCallback((stopId: number) => {
    setState((prev) => ({ ...prev, selectedStop: stopId }));
  }, []);

  const setCustomAddress = useCallback((patch: Partial<CustomAddress>) => {
    setState((prev) => ({
      ...prev,
      selectedStop: -1,
      customAddress: { ...prev.customAddress, ...patch },
    }));
  }, []);

  const setPaymentMethod = useCallback((method: PaymentMethodId) => {
    setState((prev) => ({ ...prev, paymentMethod: method }));
  }, []);

  const setPaymentDetails = useCallback((patch: Partial<PaymentDetails>) => {
    setState((prev) => ({
      ...prev,
      paymentDetails: { ...prev.paymentDetails, ...patch },
    }));
  }, []);

  const setPromoCode = useCallback((code: string) => {
    setState((prev) => ({ ...prev, promoCode: code }));
  }, []);

  const activeAddress = useMemo(() => {
    if (state.selectedStop >= 0 && EGYPT_STOPS[state.selectedStop]) {
      return EGYPT_STOPS[state.selectedStop];
    }
    return {
      id: -1,
      name: state.customAddress.name.trim() || 'مستلم مخصص',
      phone: state.customAddress.phone.trim() || '01000000000',
      governorate: state.customAddress.governorate,
      address: state.customAddress.address.trim() || 'يرجى إدخال العنوان بالتفصيل',
    };
  }, [state.selectedStop, state.customAddress]);

  return {
    state,
    boxSize,
    packedCount,
    isBoxFull,
    canGrow,
    boxCounts,
    extraItemsCount,
    totalItemsCount,
    boxSubtotalEgp,
    extraSubtotalEgp,
    merchandiseSubtotalEgp,
    promoDiscountEgp,
    discountedMerchandiseEgp,
    qualifiesFreeShipping,
    deliveryFeeEgp,
    paymentFeeEgp,
    grandTotalEgp,
    selectedWindowObj,
    selectedPaymentObj,
    activeAddress,
    tomorrowMorningClosed,
    nowTick,
    undoStack,
    newSlotIndices,
    noteUndo,
    addBars,
    replaceSlot,
    replaceFlavourWith,
    removeBar,
    resizeBox,
    mixBox,
    emptyBox,
    undoBox,
    addExtraProduct,
    updateExtraQty,
    clearAllCart,
    setNoteText,
    clearNote,
    restoreNote,
    setNoteCover,
    setDeliveryDay,
    setDeliveryWindow,
    setSelectedStop,
    setCustomAddress,
    setPaymentMethod,
    setPaymentDetails,
    setPromoCode,
  };
}

export type ShopStore = ReturnType<typeof useShopState>;
