import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  ArrowRight,
  ChevronDown,
  Clock,
  Flame,
  HelpCircle,
  MapPin,
  Menu as MenuIcon,
  MessageCircle,
  Minus,
  Navigation,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  DEFAULT_RESTAURANT_DATA,
  type FeatureHighlight,
  type GalleryItem,
  type MenuItem,
  type RestaurantData,
} from './data/defaultRestaurantData';
import { DishImage } from './components/DishImage';
import type { CartEntry } from './components/CartDrawer';
import {
  submitPublicInquiry,
  subscribePublicRestaurantData,
  type LiveRestaurantState,
} from './services/restaurantFirestore';
import { evaluateStoreStatus, getIndiaClockHour } from './utils/storeHours';

const LiveLocationMap = lazy(() =>
  import('./components/LiveLocationMap').then((m) => ({ default: m.LiveLocationMap }))
);
const CartDrawer = lazy(() =>
  import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer }))
);
const AdminPanelModal = lazy(() =>
  import('./components/AdminPanelModal').then((m) => ({ default: m.AdminPanelModal }))
);

const V1_CACHE_KEY = 'arman_chicken_point_data_v1';
const V2_CACHE_KEY = 'arman_chicken_point_data_v2';
const V3_CACHE_KEY = 'arman_chicken_point_data_v3';
const LOCAL_CACHE_KEY = 'arman_chicken_point_data_v4';
const REMOVED_FEATURE_IDS = new Set(['feat-1', 'feat-2', 'feat-3', 'feat-4']);

export default function App() {
  const [data, setData] = useState<RestaurantData>(() => {
    try {
      const cached = localStorage.getItem(LOCAL_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as Partial<RestaurantData>;
        return {
          ...DEFAULT_RESTAURANT_DATA,
          ...parsed,
          settings: {
            ...DEFAULT_RESTAURANT_DATA.settings,
            ...(parsed.settings || {}),
          },
          categories: Array.isArray(parsed.categories)
            ? parsed.categories
            : DEFAULT_RESTAURANT_DATA.categories,
          menu: Array.isArray(parsed.menu) ? parsed.menu : DEFAULT_RESTAURANT_DATA.menu,
          gallery: Array.isArray(parsed.gallery)
            ? parsed.gallery
            : DEFAULT_RESTAURANT_DATA.gallery,
          features: Array.isArray(parsed.features)
            ? parsed.features
            : DEFAULT_RESTAURANT_DATA.features,
          reviews: Array.isArray(parsed.reviews)
            ? parsed.reviews
            : DEFAULT_RESTAURANT_DATA.reviews,
          inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
        };
      }
      const prevRaw = localStorage.getItem(V3_CACHE_KEY) || localStorage.getItem(V2_CACHE_KEY);
      if (prevRaw) {
        const parsedPrev = JSON.parse(prevRaw) as Partial<RestaurantData>;
        const customFeatures = Array.isArray(parsedPrev.features)
          ? parsedPrev.features.filter((f) => !REMOVED_FEATURE_IDS.has(f.id))
          : [];
        const migrated: RestaurantData = {
          ...DEFAULT_RESTAURANT_DATA,
          ...parsedPrev,
          settings: {
            ...DEFAULT_RESTAURANT_DATA.settings,
            ...(parsedPrev.settings || {}),
            announcementEnabled: false,
            showFeaturesSection: customFeatures.length > 0,
          },
          categories: Array.isArray(parsedPrev.categories)
            ? parsedPrev.categories
            : DEFAULT_RESTAURANT_DATA.categories,
          menu: Array.isArray(parsedPrev.menu) ? parsedPrev.menu : DEFAULT_RESTAURANT_DATA.menu,
          gallery: Array.isArray(parsedPrev.gallery)
            ? parsedPrev.gallery
            : DEFAULT_RESTAURANT_DATA.gallery,
          features: customFeatures,
          reviews: Array.isArray(parsedPrev.reviews)
            ? parsedPrev.reviews
            : DEFAULT_RESTAURANT_DATA.reviews,
          inquiries: Array.isArray(parsedPrev.inquiries) ? parsedPrev.inquiries : [],
        };
        localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(migrated));
        return migrated;
      }
      const legacy = localStorage.getItem(V1_CACHE_KEY);
      if (legacy) {
        const parsedLegacy = JSON.parse(legacy) as Partial<RestaurantData>;
        const migrated: RestaurantData = {
          ...DEFAULT_RESTAURANT_DATA,
          settings: {
            ...DEFAULT_RESTAURANT_DATA.settings,
            ...(parsedLegacy.settings?.adminPin
              ? { adminPin: parsedLegacy.settings.adminPin }
              : {}),
            ...(parsedLegacy.settings?.heroImage?.startsWith('data:')
              ? { heroImage: parsedLegacy.settings.heroImage }
              : {}),
          },
        };
        localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(migrated));
        return migrated;
      }
    } catch {
      // Ignore malformed cache
    }
    return DEFAULT_RESTAURANT_DATA;
  });

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [portionChoice, setPortionChoice] = useState<Record<string, 'Full' | 'Half'>>({});

  const [cart, setCart] = useState<CartEntry[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [navDrawerOpen, setNavDrawerOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [zoomedPhoto, setZoomedPhoto] = useState<{ src: string; caption: string } | null>(null);

  // Floating desktop WhatsApp pill animated typewriter (matches #tmphPill on tmperfumehouse.com)
  const [pillOpen, setPillOpen] = useState(false);
  const [pillTyped, setPillTyped] = useState('');

  useEffect(() => {
    const phrases = ['Fresh Ghar Jaisa Khana', 'Order fast on WhatsApp'];
    let timerId: number | null = null;
    let phraseIdx = 0;
    let charIdx = 0;
    let deleting = false;

    const startTimer = window.setTimeout(() => {
      setPillOpen(true);
      const step = () => {
        const current = phrases[phraseIdx];
        if (!deleting) {
          charIdx += 1;
          setPillTyped(current.slice(0, charIdx));
          if (charIdx >= current.length) {
            deleting = true;
            timerId = window.setTimeout(step, 2200);
            return;
          }
          timerId = window.setTimeout(step, 46);
        } else {
          charIdx -= 1;
          setPillTyped(current.slice(0, Math.max(0, charIdx)));
          if (charIdx <= 0) {
            deleting = false;
            phraseIdx = (phraseIdx + 1) % phrases.length;
            timerId = window.setTimeout(step, 350);
            return;
          }
          timerId = window.setTimeout(step, 26);
        }
      };
      step();
    }, 900);

    return () => {
      window.clearTimeout(startTimer);
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, []);

  useEffect(() => {
    if (!zoomedPhoto) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomedPhoto(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [zoomedPhoto]);

  // Automatic IST clock check (updates open/close live every 30s — default 12 PM to 11 PM)
  const [istHour, setIstHour] = useState<number>(() => getIndiaClockHour());
  useEffect(() => {
    const syncClock = () => setIstHour(getIndiaClockHour());
    syncClock();
    const interval = window.setInterval(syncClock, 30000);
    return () => window.clearInterval(interval);
  }, []);

  const logoTapCountRef = useRef(0);
  const logoTapTimerRef = useRef<number | null>(null);

  const handleLogoTap = () => {
    logoTapCountRef.current += 1;
    if (logoTapTimerRef.current !== null) {
      window.clearTimeout(logoTapTimerRef.current);
    }
    if (logoTapCountRef.current >= 5) {
      logoTapCountRef.current = 0;
      logoTapTimerRef.current = null;
      setAdminOpen(true);
      return;
    }
    logoTapTimerRef.current = window.setTimeout(() => {
      logoTapCountRef.current = 0;
      logoTapTimerRef.current = null;
    }, 2500);
  };

  // Accordions matching reference footer
  const [openAccordion, setOpenAccordion] = useState<'specialties' | 'hours' | 'issue' | null>(null);

  // Footer inquiry form state
  const [inqName, setInqName] = useState('');
  const [inqPhone, setInqPhone] = useState('');
  const [inqMessage, setInqMessage] = useState('');
  const [inqSent, setInqSent] = useState(false);
  const [inqSending, setInqSending] = useState(false);

  // Subscribe to live Firestore updates so every Admin change appears immediately for all visitors
  useEffect(() => {
    let active = true;
    const remoteState: {
      hasRemoteConfig: boolean;
      menu: MenuItem[] | null;
      gallery: GalleryItem[] | null;
    } = {
      hasRemoteConfig: false,
      menu: null,
      gallery: null,
    };

    const unsubscribe = subscribePublicRestaurantData((update: Partial<LiveRestaurantState>) => {
      if (!active) return;

      if (typeof update.hasRemoteConfig === 'boolean') {
        remoteState.hasRemoteConfig = update.hasRemoteConfig;
      }
      if (update.menu !== undefined) {
        remoteState.menu = update.menu;
      }
      if (update.gallery !== undefined) {
        remoteState.gallery = update.gallery;
      }

      setData((prev) => {
        const nextSettings = update.settings
          ? {
              ...prev.settings,
              ...update.settings,
            }
          : prev.settings;

        const nextMenu =
          remoteState.menu !== null &&
          (remoteState.menu.length > 0 || remoteState.hasRemoteConfig)
            ? remoteState.menu
            : prev.menu;

        const nextGallery =
          remoteState.gallery !== null &&
          (remoteState.gallery.length > 0 || remoteState.hasRemoteConfig)
            ? remoteState.gallery
            : prev.gallery;

        const merged: RestaurantData = {
          ...prev,
          settings: nextSettings,
          categories: Array.isArray(update.categories) ? update.categories : prev.categories,
          menu: nextMenu,
          gallery: nextGallery,
          features: Array.isArray(update.features) ? update.features : prev.features,
          reviews: Array.isArray(update.reviews) ? update.reviews : prev.reviews,
        };

        try {
          localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(merged));
        } catch {
          // Ignore storage quota issues
        }
        return merged;
      });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const handleDataSaved = (updated: RestaurantData) => {
    setData(updated);
    try {
      localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota issues
    }
  };

  const handleResetDefaults = async (_pin: string): Promise<RestaurantData | null> => {
    handleDataSaved(DEFAULT_RESTAURANT_DATA);
    return DEFAULT_RESTAURANT_DATA;
  };

  const { settings, categories, menu, gallery } = data;
  const features = data.features || DEFAULT_RESTAURANT_DATA.features;
  const reviews = data.reviews || DEFAULT_RESTAURANT_DATA.reviews;

  const renderFeatureIcon = (icon: FeatureHighlight['icon']) => {
    switch (icon) {
      case 'flame':
        return <Flame className="w-4 h-4 text-[#C4122F]" />;
      case 'shield':
        return <ShieldCheck className="w-4 h-4 text-[#16A34A]" />;
      case 'clock':
        return <Clock className="w-4 h-4 text-[#D97706]" />;
      case 'truck':
        return <Truck className="w-4 h-4 text-[#2563EB]" />;
      case 'utensils':
        return <UtensilsCrossed className="w-4 h-4 text-[#C4122F]" />;
      default:
        return <Sparkles className="w-4 h-4 text-[#D97706]" />;
    }
  };

  const cleanWhatsapp = settings.whatsappNumber.replace(/\D/g, '');
  const cleanTel = settings.phone.replace(/[^\d+]/g, '');

  const whatsappDirectUrl = `https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
    `Assalamu Alaikum / Hello ${settings.name}, I would like to place an order or ask about today's menu.`
  )}`;

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menu.filter((item) => {
      const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [menu, selectedCategory, searchQuery]);

  const getPortionFor = (item: MenuItem): 'Full' | 'Half' => {
    return portionChoice[item.id] || 'Full';
  };

  const getUnitPrice = (item: MenuItem, portion: 'Full' | 'Half'): number => {
    if (portion === 'Half' && item.halfPrice) return item.halfPrice;
    return item.price;
  };

  const handleAddToCart = (item: MenuItem) => {
    if (!item.isAvailable) return;
    const portion = getPortionFor(item);
    const key = `${item.id}::${portion}`;
    const unitPrice = getUnitPrice(item, portion);

    setCart((prev) => {
      const existing = prev.find((c) => c.key === key);
      if (existing) {
        return prev.map((c) => (c.key === key ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { key, item, portion, unitPrice, quantity: 1 }];
    });
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const handleRemoveCartItem = (key: string) => {
    setCart((prev) => prev.filter((c) => c.key !== key));
  };

  const getItemCartQty = (item: MenuItem): number => {
    const portion = getPortionFor(item);
    const key = `${item.id}::${portion}`;
    return cart.find((c) => c.key === key)?.quantity || 0;
  };

  const totalCartItems = cart.reduce((sum, c) => sum + c.quantity, 0);

  const handleSubmitInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inqName.trim() || !inqMessage.trim()) return;
    setInqSending(true);
    try {
      await submitPublicInquiry(inqName.trim(), inqPhone.trim(), inqMessage.trim());
      setInqSent(true);
      setInqName('');
      setInqPhone('');
      setInqMessage('');
    } catch {
      const fallbackInq = {
        id: `inq-${Date.now()}`,
        name: inqName.trim(),
        phone: inqPhone.trim(),
        message: inqMessage.trim(),
        createdAt: new Date().toISOString(),
        status: 'New' as const,
      };
      handleDataSaved({
        ...data,
        inquiries: [fallbackInq, ...(data.inquiries || [])],
      });
      setInqSent(true);
      setInqName('');
      setInqPhone('');
      setInqMessage('');
    } finally {
      setInqSending(false);
    }
  };

  const secondaryPromoTag = settings.promoTag.toLowerCase().includes('whatsapp')
    ? 'Fresh Ghar Jaisa Khana'
    : 'Order on WhatsApp';

  const liveStatus = evaluateStoreStatus(settings, istHour);
  const displayHoursDetails = settings.hoursDetailsText.replace(
    '11:00 AM – 11:00 PM',
    '12:00 PM – 11:00 PM'
  );

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-[#fdf8f1] text-[#1F1A15] pb-[76px] md:pb-8">
      {/* TOP CRIMSON HEADER WITH SUBTLE PARTICLES & SCALLOPED WAVE BOTTOM */}
      <header className="sticky top-0 z-40 bg-[#C8102E] text-white shadow-[0_2px_10px_rgba(120,0,20,0.25)]">
        {/* Lightweight falling snow/sparkle dots inside header */}
        <div className="tm-hdr-snow" aria-hidden="true">
          <b style={{ left: '8%', '--d': '5.8s', '--w': '0s', '--x': '14px' } as React.CSSProperties} />
          <b style={{ left: '22%', '--d': '7.2s', '--w': '-2.1s', '--x': '-10px' } as React.CSSProperties} />
          <b style={{ left: '38%', '--d': '6.1s', '--w': '-4s', '--x': '18px' } as React.CSSProperties} />
          <b style={{ left: '54%', '--d': '6.9s', '--w': '-1.3s', '--x': '-14px' } as React.CSSProperties} />
          <b style={{ left: '71%', '--d': '5.4s', '--w': '-3.2s', '--x': '10px' } as React.CSSProperties} />
          <b style={{ left: '86%', '--d': '6.6s', '--w': '-0.7s', '--x': '-12px' } as React.CSSProperties} />
          <b style={{ left: '94%', '--d': '7.5s', '--w': '-2.8s', '--x': '8px' } as React.CSSProperties} />
        </div>

        <div className="relative z-10 max-w-[1240px] mx-auto px-2 sm:px-5 h-[60px] md:h-[72px] grid grid-cols-[84px_minmax(0,1fr)_84px] sm:grid-cols-[1fr_auto_1fr] items-center">
          {/* Left Zone: Menu & Search */}
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setNavDrawerOpen(true)}
              className="w-[42px] h-[42px] rounded-xl hover:bg-white/12 transition-colors cursor-pointer flex items-center justify-center"
              aria-label="Open navigation menu"
            >
              <MenuIcon className="w-[22px] h-[22px] stroke-[1.9]" />
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="w-[42px] h-[42px] rounded-xl hover:bg-white/12 transition-colors cursor-pointer flex items-center justify-center"
              aria-label="Search menu"
            >
              <Search className="w-[21px] h-[21px] stroke-[1.9]" />
            </button>
          </div>

          {/* Center Zone: Stacked Brand Logo (5 taps to open Admin Panel) */}
          <button
            type="button"
            onClick={handleLogoTap}
            className="flex items-center justify-center gap-2 font-display font-bold tracking-tight text-white whitespace-nowrap min-w-0 cursor-pointer select-none touch-manipulation active:scale-[0.98] transition-transform mx-auto"
            aria-label={settings.name}
          >
            <span className="inline-flex flex-col items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white text-[#C8102E] font-extrabold text-[10px] sm:text-[11px] leading-none tracking-tight shrink-0 shadow-sm">
              {settings.shortName}
            </span>
            <span className="flex flex-col items-start text-left uppercase leading-[0.96] text-[11px] sm:text-[13px] font-bold tracking-wide">
              <span className="truncate max-w-[125px] sm:max-w-none">
                {settings.name.split(' ').slice(0, 2).join(' ') || settings.name}
              </span>
              {settings.name.split(' ').length > 2 && (
                <span className="truncate max-w-[125px] sm:max-w-none">
                  {settings.name.split(' ').slice(2).join(' ')}
                </span>
              )}
            </span>
          </button>

          {/* Right Zone: 3D WhatsApp Orb + Handwritten Nanum Pen Script Tag + Order Bag */}
          <div className="flex items-center justify-end gap-0.5 sm:gap-1.5 shrink-0">
            <div className="relative flex items-center">
              <motion.a
                whileHover={{ scale: 1.07 }}
                whileTap={{ scale: 0.93 }}
                href={whatsappDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tm-wa-orb relative inline-grid place-items-center w-[30px] h-[30px] sm:w-[38px] sm:h-[38px] rounded-full text-white mr-1 sm:mr-2"
                aria-label="Chat or order on WhatsApp"
              >
                <MessageCircle className="w-[17px] h-[17px] sm:w-[22px] sm:h-[22px] fill-white stroke-white" />
              </motion.a>

              {settings.showPromoTag && settings.promoTag && (
                <div className="tm-wa-tag" aria-hidden="true">
                  <span>{settings.promoTag}</span>
                  <span>{secondaryPromoTag}</span>
                </div>
              )}
            </div>

            {settings.enableWhatsappOrdering && (
              <motion.button
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={() => setCartOpen(true)}
                className="relative w-[42px] h-[42px] rounded-xl hover:bg-white/12 transition-colors cursor-pointer flex items-center justify-center"
                aria-label="Open order bag"
              >
                <ShoppingBag className="w-[22px] h-[22px] stroke-[1.9]" />
                {totalCartItems > 0 && (
                  <motion.span
                    key={totalCartItems}
                    initial={{ scale: 0.6 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                    className="absolute top-[2px] right-[2px] min-w-[18px] h-[18px] px-[5px] rounded-full bg-[#111] text-white text-[11px] font-bold grid place-items-center tabular-nums shadow"
                  >
                    {totalCartItems}
                  </motion.span>
                )}
              </motion.button>
            )}
          </div>
        </div>

        {/* Expandable Search Bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 bg-[#A50E27] px-3 sm:px-5 border-t border-white/15 overflow-hidden"
            >
              <div className="max-w-[1160px] mx-auto flex items-center gap-2 py-2.5">
                <Search className="w-4 h-4 text-white/75 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    const menuEl = document.getElementById('menu');
                    if (menuEl && e.target.value.length === 1) {
                      menuEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                  }}
                  placeholder="Search mutton, jhinga, machhi, chicken, rotla..."
                  autoFocus
                  className="w-full bg-transparent text-base sm:text-sm text-white placeholder:text-white/70 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-xs text-white/80 hover:text-white cursor-pointer px-2 py-1"
                  >
                    Clear
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Crisp irregular scalloped wave bottom blending seamlessly into #fdf8f1 */}
        <div className="h-[11px] w-full crimson-wave-bottom relative z-10 -mb-[1px]" aria-hidden="true" />
      </header>

      {/* Optional Admin-Controlled Offer / Announcement Strip */}
      {settings.announcementEnabled && settings.announcementText && (
        <div className="bg-[#fbe7db] border-b border-[#eadfd2] text-[#78350d] px-3 py-1.5 text-center text-xs font-semibold">
          {settings.announcementText}
        </div>
      )}

      <main id="top" className="relative z-20 max-w-[1160px] mx-auto px-[18px]">
        {/* HERO SPLIT SECTION (.stp-hero: Text Left, 4/3 Shadowed Media Right on Desktop; Media First on Mobile) */}
        <section className="pt-[22px] md:pt-[34px] pb-[10px]">
          <div className="grid grid-cols-1 md:grid-cols-[1fr_1.1fr] gap-[18px] md:gap-[34px] items-center">
            {/* LEFT TEXT COLUMN */}
            <div className="space-y-0">
              {/* Live Open / Closed Status Badge matching .stp-live (Auto 12 PM - 11 PM IST) */}
              <div>
                <span
                  className={`inline-flex items-center gap-2 rounded-full px-[14px] py-[6px] text-[13px] font-bold border ${
                    liveStatus.isOpen
                      ? 'bg-white border-[#eadfd2] text-[#1F1A15]'
                      : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                  }`}
                >
                  <i
                    aria-hidden="true"
                    className={liveStatus.isOpen ? 'stp-dot-pulse' : 'stp-dot-off'}
                  />
                  <span>{liveStatus.badgeText}</span>
                </span>
              </div>

              <h1 className="font-display text-[clamp(34px,5vw,58px)] font-bold leading-[1.02] tracking-[-0.5px] text-[#1F1A15] mt-[14px] mb-[10px] text-balance">
                {settings.heroHeadline}
              </h1>

              <p className="text-[16.5px] leading-[1.55] text-[#4b433b] max-w-[520px] mb-[14px]">
                {settings.heroSubtitle}
              </p>

              <p className="flex items-start gap-[10px] text-[14.5px] text-[#4b433b] max-w-[520px] mb-[6px]">
                <MapPin className="w-5 h-5 text-[#e8722c] shrink-0 mt-[1px]" />
                <span>{settings.address}</span>
              </p>

              <p className="text-[14.5px] text-[#4b433b] pl-[30px] max-w-[520px] mb-[20px] tabular-nums">
                Phone:{' '}
                <a
                  href={`tel:${cleanTel}`}
                  className="font-semibold text-[#1F1A15] hover:text-[#e8722c] underline decoration-[#eadfd2]"
                >
                  {settings.phone}
                </a>
              </p>

              {/* Desktop Hero Action Row (Hidden on mobile <=820px where fixed .stp-bar takes over, + Explore Menu anchor) */}
              <div className="hidden md:flex flex-wrap items-center gap-[10px]">
                <motion.a
                  whileTap={{ scale: 0.97 }}
                  href="#menu"
                  className="inline-flex items-center justify-center gap-[9px] bg-[#1F1A15] hover:bg-[#332B24] text-white font-bold text-[15.5px] leading-[1.1] px-[22px] py-[14px] rounded-[14px] transition-colors whitespace-nowrap"
                >
                  <UtensilsCrossed className="w-[19px] h-[19px] shrink-0" />
                  <span>Full Menu</span>
                </motion.a>
                <motion.a
                  whileTap={{ scale: 0.97 }}
                  href={settings.mapsShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-[9px] bg-white hover:bg-[#fdf8f1] text-[#1F1A15] border-[1.5px] border-[#1F1A15] font-bold text-[15.5px] leading-[1.1] px-[22px] py-[14px] rounded-[14px] transition-colors whitespace-nowrap"
                >
                  <Navigation className="w-[19px] h-[19px] shrink-0" />
                  <span>Directions</span>
                </motion.a>
                <motion.a
                  whileTap={{ scale: 0.97 }}
                  href={whatsappDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-[9px] bg-[#25D366] hover:bg-[#1fb055] text-white font-bold text-[15.5px] leading-[1.1] px-[22px] py-[14px] rounded-[14px] transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-[19px] h-[19px] shrink-0" />
                  <span>WhatsApp</span>
                </motion.a>
              </div>
            </div>

            {/* RIGHT MEDIA COLUMN (order-first on mobile so hero image sits cleanly at top like tmperfumehouse.com) */}
            <div className="order-first md:order-last relative group">
              {settings.warmLighting && (
                <div
                  aria-hidden="true"
                  className="absolute -inset-2 rounded-[28px] bg-gradient-to-br from-[#e8722c]/18 via-[#C8102E]/10 to-transparent blur-xl pointer-events-none"
                />
              )}
              <div className="relative rounded-[24px] overflow-hidden aspect-[4/3] bg-gradient-to-br from-[#efe4d6] to-[#e3d2bd] shadow-[0_20px_50px_rgba(60,35,10,0.16)]">
                <DishImage
                  src={settings.heroImage}
                  alt={`${settings.name} Restaurant in ${settings.city}`}
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  priority
                />
                {settings.warmLighting && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#1F1A15]/20 via-transparent to-[#e8722c]/8 pointer-events-none"
                  />
                )}
              </div>
            </div>
          </div>
        </section>

        {/* HOW TO REACH US — LIVE LOCATION SECTION (.stp-sec + .stp-steps) */}
        {settings.showLocationSection && (
        <motion.section
          id="location"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.38, ease: [0.2, 0.8, 0.2, 1] }}
          className="scroll-mt-24 pt-[38px]"
        >
          <div>
            <h2 className="font-display text-[clamp(24px,3vw,34px)] font-bold leading-[1.1] text-[#1F1A15] mb-[6px]">
              How to reach us
            </h2>
            <p className="text-[15px] text-[#7A7067] mb-[16px]">
              Find us on the map.
            </p>
          </div>

          <Suspense
            fallback={
              <div className="rounded-[22px] border border-[#eadfd2] bg-[#e9e3da] h-[270px] sm:h-[360px] flex items-center justify-center text-xs font-semibold text-[#7A7067]">
                Loading live map...
              </div>
            }
          >
            <LiveLocationMap
              latitude={settings.latitude}
              longitude={settings.longitude}
              storeName={settings.name}
              address={settings.address}
              mapsShareUrl={settings.mapsShareUrl}
            />
          </Suspense>

          {/* Exact 3-column .stp-steps row: Step 1 | Step 2 | Open in Google Maps full-height CTA */}
          <ol className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-[10px] items-stretch mt-[12px]">
            <li className="flex gap-3 items-start bg-white border border-[#eadfd2] rounded-[16px] p-[14px] text-[14.5px] hover:border-[#d4c3b0] transition-colors">
              <b className="w-[28px] h-[28px] rounded-full bg-[#1F1A15] text-white grid place-items-center text-[13px] font-bold shrink-0 tabular-nums">
                1
              </b>
              <span className="font-medium text-[#1F1A15]">{settings.landmarkStep1}</span>
            </li>

            <li className="flex gap-3 items-start bg-white border border-[#eadfd2] rounded-[16px] p-[14px] text-[14.5px] hover:border-[#d4c3b0] transition-colors">
              <b className="w-[28px] h-[28px] rounded-full bg-[#1F1A15] text-white grid place-items-center text-[13px] font-bold shrink-0 tabular-nums">
                2
              </b>
              <div>
                <span className="font-medium text-[#1F1A15]">{settings.landmarkStep2}</span>
                <small className="block text-[#7A7067] text-[12.5px] mt-0.5 tabular-nums">
                  Lost? Call {settings.phone} and we will guide you.
                </small>
              </div>
            </li>

            <li className="flex">
              <motion.a
                whileTap={{ scale: 0.97 }}
                href={settings.mapsShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-full inline-flex items-center justify-center gap-[9px] bg-[#1F1A15] hover:bg-[#332B24] text-white font-bold text-[15.5px] leading-[1.1] px-[22px] py-[14px] rounded-[14px] transition-colors whitespace-nowrap"
              >
                <Navigation className="w-[18px] h-[18px] shrink-0" />
                <span>Open in Google Maps</span>
              </motion.a>
            </li>
          </ol>
        </motion.section>
        )}

        {/* INSIDE THE RESTAURANT — 5-COLUMN GALLERY WITH LIGHTBOX ZOOM (.stp-gal + .stp-ph + .stp-zoom) */}
        {settings.showGallerySection && (
        <motion.section
          id="gallery"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.38, ease: [0.2, 0.8, 0.2, 1] }}
          className="scroll-mt-24 pt-[38px]"
        >
          <div>
            <h2 className="font-display text-[clamp(24px,3vw,34px)] font-bold leading-[1.1] text-[#1F1A15] mb-[6px]">
              Inside the restaurant
            </h2>
            <p className="text-[15px] text-[#7A7067] mb-[16px]">
              A first look before you come. Tap any photo to zoom.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-[12px]">
            {gallery.map((gal, idx) => (
              <motion.figure
                key={gal.id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.32, delay: Math.min(idx * 0.05, 0.25), ease: [0.2, 0.8, 0.2, 1] }}
                onClick={() => setZoomedPhoto({ src: gal.image, caption: gal.caption })}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setZoomedPhoto({ src: gal.image, caption: gal.caption });
                  }
                }}
                aria-label={`View larger photo: ${gal.caption}`}
                className="group relative m-0 aspect-square rounded-[16px] overflow-hidden bg-gradient-to-br from-[#efe4d6] to-[#e3d2bd] cursor-zoom-in border border-[#eadfd2]/70"
              >
                <DishImage
                  src={gal.image}
                  alt={gal.caption}
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
                {gal.caption && (
                  <figcaption className="absolute left-[8px] bottom-[8px] right-[8px] bg-white/94 rounded-[10px] px-[9px] py-[5px] text-[12px] font-bold text-[#1F1A15] whitespace-nowrap overflow-hidden text-ellipsis shadow-sm transition-transform duration-300 group-hover:-translate-y-0.5">
                    {gal.caption}
                  </figcaption>
                )}
              </motion.figure>
            ))}
          </div>
        </motion.section>
        )}

        {/* RESTAURANT FEATURES / HIGHLIGHTS (Admin Controlled) */}
        {settings.showFeaturesSection && features.length > 0 && (
          <section className="pt-[38px] grid grid-cols-2 lg:grid-cols-4 gap-3">
            {features.map((feat) => (
              <div
                key={feat.id}
                className="p-4 rounded-[16px] border border-[#eadfd2] bg-white space-y-1.5 shadow-[0_6px_20px_rgba(74,37,17,0.06)]"
              >
                <div className="w-8 h-8 rounded-xl bg-[#fdf8f1] border border-[#eadfd2] flex items-center justify-center">
                  {renderFeatureIcon(feat.icon)}
                </div>
                <h3 className="font-display font-bold text-sm text-[#1F1A15]">
                  {feat.title}
                </h3>
                <p className="text-xs text-[#7A7067] leading-relaxed">
                  {feat.description}
                </p>
              </div>
            ))}
          </section>
        )}

        {/* FULL INTERACTIVE MENU & WHATSAPP ORDERING */}
        {settings.showMenuSection && (
        <section id="menu" className="scroll-mt-24 pt-[38px] space-y-4 sm:space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-[clamp(24px,3vw,34px)] font-bold leading-[1.1] text-[#1F1A15] mb-[6px]">
                Our fresh menu
              </h2>
              <p className="text-[15px] text-[#7A7067]">
                Home-made style non-veg · Add dishes to your bag or tap WhatsApp to order.
              </p>
            </div>
            {totalCartItems > 0 && settings.enableWhatsappOrdering && (
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="inline-flex items-center gap-2 min-h-[42px] bg-[#1F1A15] text-white text-xs font-bold px-4 py-2 rounded-[14px] hover:bg-[#332B24] transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap shadow-sm"
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="tabular-nums">View Bag ({totalCartItems})</span>
              </button>
            )}
          </div>

          {/* Interactive Category Filter Bar */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-[18px] px-[18px] sm:mx-0 sm:px-0 pb-1">
            {['All', ...categories].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#1F1A15] text-white border-[#1F1A15]'
                    : 'bg-white text-[#4b433b] border-[#eadfd2] hover:border-[#e8722c] hover:text-[#1F1A15]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Menu Grid */}
          {filteredMenu.length === 0 ? (
            <div className="p-8 text-center rounded-[20px] border border-[#eadfd2] bg-white">
              <p className="font-bold text-[#1F1A15]">No dishes match your search.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                }}
                className="mt-2 text-xs font-bold text-[#e8722c] hover:underline cursor-pointer"
              >
                Show all menu items
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredMenu.map((item) => {
                const portion = getPortionFor(item);
                const unitPrice = getUnitPrice(item, portion);
                const qtyInCart = getItemCartQty(item);
                const quickItemWaUrl = `https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
                  `Hello ${settings.name}, I want to order: ${item.name} (${portion}) - ₹${unitPrice}`
                )}`;

                return (
                  <motion.article
                    key={item.id}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.08 }}
                    transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
                    className={`group rounded-[20px] border border-[#eadfd2] bg-white overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-1 shadow-[0_6px_20px_rgba(74,37,17,0.06)] hover:shadow-[0_14px_34px_rgba(74,37,17,0.12)] ${
                      !item.isAvailable ? 'opacity-70' : ''
                    }`}
                  >
                    <div className="relative aspect-[4/3] bg-gradient-to-br from-[#efe4d6] to-[#e3d2bd] overflow-hidden">
                      <DishImage
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                      {!item.isAvailable && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                          <span className="bg-white text-[#1F1A15] text-xs font-bold px-3 py-1.5 rounded-full">
                            Currently Sold Out
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-1.5">
                        {/* Clean unboxed metadata with dot separators */}
                        <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#7A7067]">
                          <span>{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.spiceLevel}</span>
                          {item.isBestseller && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#e8722c] font-bold">Bestseller</span>
                            </>
                          )}
                        </div>

                        <h3 className="font-display font-bold text-[17px] text-[#1F1A15] leading-snug">
                          {item.name}
                        </h3>

                        <p className="text-xs text-[#7A7067] leading-relaxed line-clamp-2">
                          {item.description}
                        </p>
                      </div>

                      <div className="space-y-3 pt-1">
                        {/* Portion Toggle + Price */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-baseline gap-1.5">
                            <span className="font-display text-lg font-bold text-[#1F1A15] tabular-nums">
                              ₹{unitPrice}
                            </span>
                            {item.portionLabel && !item.halfPrice && (
                              <span className="text-[11px] text-[#7A7067]">{item.portionLabel}</span>
                            )}
                          </div>

                          {item.halfPrice ? (
                            <div className="inline-flex items-center bg-[#fdf8f1] border border-[#eadfd2] rounded-full p-0.5 text-[11px] font-bold">
                              <button
                                type="button"
                                onClick={() =>
                                  setPortionChoice((p) => ({ ...p, [item.id]: 'Half' }))
                                }
                                className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                                  portion === 'Half'
                                    ? 'bg-[#1F1A15] text-white'
                                    : 'text-[#7A7067]'
                                }`}
                              >
                                Half
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setPortionChoice((p) => ({ ...p, [item.id]: 'Full' }))
                                }
                                className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                                  portion === 'Full'
                                    ? 'bg-[#1F1A15] text-white'
                                    : 'text-[#7A7067]'
                                }`}
                              >
                                Full
                              </button>
                            </div>
                          ) : null}
                        </div>

                        {/* Actions: Add to Bag + Instant WhatsApp */}
                        {settings.enableWhatsappOrdering ? (
                          <div className="flex items-center gap-2">
                            {qtyInCart > 0 ? (
                              <div className="flex-1 min-h-[42px] inline-flex items-center justify-between bg-[#1F1A15] text-white rounded-[14px] px-2 py-1">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateQty(`${item.id}::${portion}`, -1)}
                                  className="p-2 hover:bg-white/15 rounded-lg cursor-pointer"
                                  aria-label="Decrease quantity"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="text-xs font-bold tabular-nums">{qtyInCart}</span>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateQty(`${item.id}::${portion}`, 1)}
                                  className="p-2 hover:bg-white/15 rounded-lg cursor-pointer"
                                  aria-label="Increase quantity"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={!item.isAvailable}
                                onClick={() => handleAddToCart(item)}
                                className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 bg-[#1F1A15] hover:bg-[#332B24] disabled:opacity-40 text-white text-xs font-bold py-2.5 px-3 rounded-[14px] transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add to Order</span>
                              </button>
                            )}

                            <a
                              href={quickItemWaUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[42px] inline-flex items-center justify-center gap-1 bg-[#25D366] hover:bg-[#1fb055] text-white text-xs font-bold py-2.5 px-3 rounded-[14px] transition-colors whitespace-nowrap"
                              title="Order this item directly on WhatsApp"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>WhatsApp</span>
                            </a>
                          </div>
                        ) : (
                          <a
                            href={`tel:${cleanTel}`}
                            className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 bg-[#1F1A15] hover:bg-[#332B24] text-white text-xs font-bold py-2.5 px-3 rounded-[14px] transition-colors whitespace-nowrap"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>Call to Order</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>
        )}

        {/* CUSTOMER REVIEWS (Admin Controlled) */}
        {settings.showReviewsSection && reviews.length > 0 && (
          <section className="pt-[38px] space-y-4">
            <div>
              <h2 className="font-display text-[clamp(24px,3vw,34px)] font-bold leading-[1.1] text-[#1F1A15] mb-[6px]">
                Guest reviews
              </h2>
              <p className="text-[15px] text-[#7A7067]">
                Loved by families and foodies across Sihor.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 rounded-[20px] border border-[#eadfd2] bg-white space-y-2 shadow-[0_6px_20px_rgba(74,37,17,0.06)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm text-[#1F1A15]">
                      {rev.author}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#e8722c] tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-[#e8722c]" />
                      {rev.rating}.0
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#4b433b] leading-relaxed">
                    "{rev.comment}"
                  </p>
                  <p className="text-[11px] text-[#7A7067]">{rev.dateLabel}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* SEE YOU SOON DARK HORIZONTAL BAND (.stp-band) */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.36, ease: [0.2, 0.8, 0.2, 1] }}
          className="relative overflow-hidden bg-[#1F1A15] text-white rounded-[24px] p-[28px] my-[38px] flex flex-wrap items-center justify-between gap-[18px]"
        >
          {settings.warmLighting && (
            <div
              aria-hidden="true"
              className="absolute -top-16 -right-16 w-52 h-52 rounded-full bg-[#e8722c]/18 blur-2xl pointer-events-none"
            />
          )}
          <div className="relative">
            <h2 className="font-display text-[clamp(24px,3vw,34px)] font-bold leading-[1.1] text-white m-0">
              See you soon
            </h2>
            <p className="text-[15px] text-[#d9cfc4] mt-[6px] mb-0">
              {liveStatus.hoursSummary} · {liveStatus.badgeText}
            </p>
          </div>

          <div className="relative flex flex-wrap items-center gap-[10px]">
            <motion.a
              whileTap={{ scale: 0.97 }}
              href={whatsappDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-[9px] bg-[#25D366] hover:bg-[#1fb055] text-white font-bold text-[15.5px] leading-[1.1] px-[22px] py-[14px] rounded-[14px] transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-[19px] h-[19px]" />
              <span>WhatsApp us</span>
            </motion.a>

            <motion.a
              whileTap={{ scale: 0.97 }}
              href={`tel:${cleanTel}`}
              className="inline-flex items-center justify-center gap-[9px] bg-transparent border-[1.5px] border-white text-white font-bold text-[15.5px] leading-[1.1] px-[22px] py-[14px] rounded-[14px] hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              <Phone className="w-[19px] h-[19px]" />
              <span>Call</span>
            </motion.a>
          </div>
        </motion.section>

        {/* EDITORIAL FOOTER (.ftr + .ftr__store + .tm-help + .ftr__copy) */}
        <footer className="bg-[#fdf8f1] text-[#000] pt-2 pb-[20px]">
          <div className="h-3 w-full zigzag-divider mb-6" aria-hidden="true" />

          <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr] gap-y-3 gap-x-7 items-start">
            <p className="text-[13.5px] leading-[1.6] text-[#1F1A15] md:pt-3">
              {settings.brandStory}
            </p>

            {/* Our Specialties Accordion / Menu Column */}
            <div className="border-b border-[#e6e6e6] md:border-b-0">
              <button
                type="button"
                onClick={() =>
                  setOpenAccordion((curr) => (curr === 'specialties' ? null : 'specialties'))
                }
                className="w-full py-[14px] pb-2 flex items-center justify-between text-left font-medium text-[16px] text-[#1F1A15] cursor-pointer"
              >
                <span>Our Specialties</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#7A7067] transition-transform duration-200 ${
                    openAccordion === 'specialties' ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <AnimatePresence initial={false}>
                {openAccordion === 'specialties' && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="pb-4 text-[13.5px] text-[#333] leading-relaxed">
                      {settings.specialtiesText}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Opening Hours Accordion / Menu Column */}
            <div className="border-b border-[#e6e6e6] md:border-b-0">
              <button
                type="button"
                onClick={() => setOpenAccordion((curr) => (curr === 'hours' ? null : 'hours'))}
                className="w-full py-[14px] pb-2 flex items-center justify-between text-left font-medium text-[16px] text-[#1F1A15] cursor-pointer"
              >
                <span>Opening Hours & Catering</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#7A7067] transition-transform duration-200 ${
                    openAccordion === 'hours' ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <AnimatePresence initial={false}>
                {openAccordion === 'hours' && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="pb-4 text-[13.5px] text-[#333] leading-relaxed">
                      {displayHoursDetails}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Visit Dark Action Card matching .ftr__store with orange gradient circle pin */}
          <div className="py-[6px] mt-4">
            <motion.a
              whileTap={{ scale: 0.99 }}
              href={settings.mapsShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-[12px] my-[8px] px-[14px] py-[11px] rounded-[14px] bg-[#1d1815] hover:bg-[#2a221d] text-white shadow-[0_6px_16px_rgba(29,24,21,0.18)] hover:shadow-[0_10px_22px_rgba(29,24,21,0.26)] hover:-translate-y-[2px] transition-all duration-200"
            >
              <span
                className="w-[38px] h-[38px] rounded-full grid place-items-center shrink-0"
                style={{ background: 'linear-gradient(135deg, #ff8a3d, #e8722c)' }}
                aria-hidden="true"
              >
                <MapPin className="w-[19px] h-[19px] text-white" />
              </span>
              <span className="flex flex-col leading-[1.25] min-w-0 flex-1">
                <b className="text-[14.5px] font-bold tracking-[0.2px] truncate">
                  {settings.footerCardTitle}
                </b>
                <small className="text-[12px] text-[#d9cfc6] mt-[1px] truncate">
                  {settings.footerCardSubtitle}
                </small>
              </span>
              <ArrowRight className="w-[18px] h-[18px] opacity-85 shrink-0 transition-transform duration-200 group-hover:translate-x-[3px]" />
            </motion.a>
          </div>

          {/* Expandable Inquiry / Feedback Card matching .tm-help */}
          <div className="mt-[18px] max-w-[500px] mx-auto overflow-hidden bg-[#f7f3eb] border border-[#e5dfd5] rounded-[12px]">
            <button
              type="button"
              onClick={() => setOpenAccordion((curr) => (curr === 'issue' ? null : 'issue'))}
              className="w-full min-h-[52px] px-[14px] py-[10px] flex items-center gap-[10px] text-left cursor-pointer"
            >
              <span className="w-[28px] h-[28px] rounded-full bg-[#111] text-white flex items-center justify-center shrink-0 font-serif text-[15px] leading-none">
                ?
              </span>
              <span className="flex-1 min-w-0 font-serif text-[16px] leading-[1.2] text-[#111]">
                Bulk party order or feedback?
              </span>
              <span className="w-[26px] h-[26px] rounded-full bg-black/[0.06] text-[#111] flex items-center justify-center shrink-0">
                <ChevronDown
                  className={`w-[14px] h-[14px] transition-transform duration-200 ${
                    openAccordion === 'issue' ? 'rotate-180' : ''
                  }`}
                />
              </span>
            </button>

            <AnimatePresence initial={false}>
              {openAccordion === 'issue' && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
                  className="overflow-hidden"
                >
                  <div className="px-[18px] pb-[18px] pt-3 border-t border-[#e5dfd5]">
                    {inqSent ? (
                      <div className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-xs rounded-xl p-3">
                        Thank you! Your message has been sent to {settings.name}. For faster reply, message us on WhatsApp.
                      </div>
                    ) : (
                      <form onSubmit={handleSubmitInquiry} className="space-y-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            required
                            value={inqName}
                            onChange={(e) => setInqName(e.target.value)}
                            placeholder="Your Name *"
                            className="px-3 py-2 text-xs rounded-lg border border-[#e5dfd5] bg-white"
                          />
                          <input
                            type="tel"
                            value={inqPhone}
                            onChange={(e) => setInqPhone(e.target.value)}
                            placeholder="Phone Number"
                            className="px-3 py-2 text-xs rounded-lg border border-[#e5dfd5] bg-white"
                          />
                        </div>
                        <textarea
                          rows={2}
                          required
                          value={inqMessage}
                          onChange={(e) => setInqMessage(e.target.value)}
                          placeholder="Write your bulk catering inquiry or feedback..."
                          className="w-full px-3 py-2 text-xs rounded-lg border border-[#e5dfd5] bg-white resize-none"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="submit"
                            disabled={inqSending}
                            className="bg-[#111] hover:bg-[#292929] text-white text-[11px] font-semibold tracking-[0.8px] uppercase px-4 h-[38px] rounded-[5px] cursor-pointer"
                          >
                            {inqSending ? 'Sending...' : 'Send Message'}
                          </button>
                          <a
                            href={whatsappDirectUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 bg-[#25D366] hover:bg-[#1fb055] text-white text-[11px] font-semibold tracking-[0.5px] uppercase px-3.5 h-[38px] rounded-[5px]"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      </form>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Quiet Footer Credits matching .ftr__copy */}
          <p className="text-[13px] text-[#333] text-center border-t-[6px] border-[#ececec] mt-[24px] pt-[18px]">
            &copy; {new Date().getFullYear()} {settings.name} · {settings.city} · {settings.address}
          </p>
        </footer>
      </main>

      {/* DESKTOP FLOATING WHATSAPP PILL (#tmphPill — hidden on mobile where .stp-bar appears, and when modals are open) */}
      {!cartOpen && !navDrawerOpen && !adminOpen && !zoomedPhoto && (
        <a
          href={whatsappDirectUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Order fresh khana on WhatsApp"
          className="hidden md:flex tmph-pill-wrap"
        >
          <div className="w-[52px] h-[52px] min-w-[52px] flex items-center justify-center bg-[#1a7a3a] shrink-0">
            <MessageCircle className="w-[26px] h-[26px] fill-white stroke-white" />
          </div>
          <div
            className={`overflow-hidden whitespace-nowrap flex flex-col justify-center transition-all duration-500 ${
              pillOpen ? 'max-w-[260px] pr-[20px]' : 'max-w-0 pr-0'
            }`}
          >
            <div className="text-[9.5px] font-semibold text-white/75 flex items-center gap-[5px] mb-[2px] pl-[4px]">
              <span className="tmph-pill-dot" />
              <span>{liveStatus.isOpen ? 'Kitchen Open' : `Opens ${liveStatus.opensText}`}</span>
            </div>
            <div className="flex items-center gap-[2px] pl-[4px]">
              <span className="text-[13px] font-bold text-white whitespace-nowrap">
                {pillTyped}
              </span>
              <span className="tmph-pill-cursor" />
            </div>
          </div>
        </a>
      )}

      {/* MOBILE STICKY BOTTOM 3-BUTTON BAR (.stp-bar — hidden on desktop >=820px, shown on mobile) */}
      {settings.showStickyBar && (
      <nav
        aria-label="Store actions"
        className="md:hidden grid grid-cols-3 gap-[8px] fixed left-0 right-0 bottom-0 z-30 px-[12px] pt-[10px] pb-[calc(10px+env(safe-area-inset-bottom))] bg-white border-t border-[#eadfd2] shadow-[0_-8px_24px_rgba(0,0,0,0.08)]"
      >
        <motion.a
          whileTap={{ scale: 0.96 }}
          href={settings.mapsShareUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 bg-[#1F1A15] text-white font-bold text-[14px] leading-[1.1] py-[12px] px-[6px] rounded-[14px] whitespace-nowrap"
        >
          <Navigation className="w-3.5 h-3.5 shrink-0" />
          <span>Directions</span>
        </motion.a>

        <motion.a
          whileTap={{ scale: 0.96 }}
          href={`tel:${cleanTel}`}
          className="inline-flex items-center justify-center gap-1.5 bg-white text-[#1F1A15] border-[1.5px] border-[#1F1A15] font-bold text-[14px] leading-[1.1] py-[12px] px-[6px] rounded-[14px] whitespace-nowrap"
        >
          <Phone className="w-3.5 h-3.5 shrink-0" />
          <span>Call</span>
        </motion.a>

        {totalCartItems > 0 && settings.enableWhatsappOrdering ? (
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 bg-[#25D366] text-white font-bold text-[14px] leading-[1.1] py-[12px] px-[6px] rounded-[14px] whitespace-nowrap cursor-pointer"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="tabular-nums">WhatsApp ({totalCartItems})</span>
          </motion.button>
        ) : (
          <motion.a
            whileTap={{ scale: 0.96 }}
            href={whatsappDirectUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 bg-[#25D366] text-white font-bold text-[14px] leading-[1.1] py-[12px] px-[6px] rounded-[14px] whitespace-nowrap"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span>WhatsApp</span>
          </motion.a>
        )}
      </nav>
      )}

      {/* GALLERY LIGHTBOX ZOOM MODAL (.stp-zoom) */}
      <AnimatePresence>
        {zoomedPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setZoomedPhoto(null)}
            className="fixed inset-0 z-[999] bg-[rgba(10,6,3,0.9)] flex flex-col items-center justify-center p-5 cursor-zoom-out"
            role="dialog"
            aria-modal="true"
            aria-label={zoomedPhoto.caption || 'Gallery photo preview'}
          >
            <button
              type="button"
              onClick={() => setZoomedPhoto(null)}
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
              aria-label="Close photo preview"
            >
              <X className="w-5 h-5" />
            </button>
            <motion.img
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
              src={zoomedPhoto.src}
              alt={zoomedPhoto.caption}
              className="max-w-full max-h-[82vh] rounded-[12px] object-contain shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
            {zoomedPhoto.caption && (
              <p className="mt-3 px-4 py-1.5 rounded-full bg-white/95 text-[#1F1A15] text-sm font-bold">
                {zoomedPhoto.caption}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* SLIDE-OUT NAVIGATION DRAWER */}
      <AnimatePresence>
        {navDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex bg-black/50 backdrop-blur-[2px]"
            onClick={() => setNavDrawerOpen(false)}
          >
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="w-[82vw] max-w-xs bg-[#fdf8f1] h-full shadow-2xl flex flex-col justify-between p-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-[#eadfd2] pb-3">
                  <span className="font-display font-bold text-base text-[#C8102E]">
                    {settings.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setNavDrawerOpen(false)}
                    className="p-2 rounded-xl hover:bg-white cursor-pointer"
                    aria-label="Close navigation menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="flex flex-col space-y-1.5 text-sm font-bold text-[#1F1A15]">
                  <a
                    href="#top"
                    onClick={() => setNavDrawerOpen(false)}
                    className="px-3.5 py-3 rounded-xl hover:bg-white transition-colors"
                  >
                    Store Overview
                  </a>
                  <a
                    href="#location"
                    onClick={() => setNavDrawerOpen(false)}
                    className="px-3.5 py-3 rounded-xl hover:bg-white transition-colors"
                  >
                    Live Location & Map
                  </a>
                  <a
                    href="#gallery"
                    onClick={() => setNavDrawerOpen(false)}
                    className="px-3.5 py-3 rounded-xl hover:bg-white transition-colors"
                  >
                    Inside the Restaurant
                  </a>
                  <a
                    href="#menu"
                    onClick={() => setNavDrawerOpen(false)}
                    className="px-3.5 py-3 rounded-xl hover:bg-white transition-colors"
                  >
                    Full Menu & Order
                  </a>
                  {settings.enableWhatsappOrdering && (
                    <button
                      type="button"
                      onClick={() => {
                        setNavDrawerOpen(false);
                        setCartOpen(true);
                      }}
                      className="text-left px-3.5 py-3 rounded-xl hover:bg-white transition-colors cursor-pointer"
                    >
                      Order Bag ({totalCartItems})
                    </button>
                  )}
                </nav>
              </div>

              <div className="space-y-2 pt-4 border-t border-[#eadfd2] text-xs text-[#7A7067]">
                <p className="font-bold text-[#1F1A15]">{settings.phone}</p>
                <p>{settings.address}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* WHATSAPP CART DRAWER */}
      {cartOpen && (
        <Suspense fallback={null}>
          <CartDrawer
            open={cartOpen}
            onClose={() => setCartOpen(false)}
            cart={cart}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveCartItem}
            onClearCart={() => setCart([])}
            storeName={settings.name}
            whatsappNumber={settings.whatsappNumber}
            address={settings.address}
          />
        </Suspense>
      )}

      {/* FULL CONTROL ADMIN PANEL */}
      {adminOpen && (
        <Suspense fallback={null}>
          <AdminPanelModal
            open={adminOpen}
            onClose={() => setAdminOpen(false)}
            publicData={data}
            onDataSaved={handleDataSaved}
            onResetDefaults={handleResetDefaults}
          />
        </Suspense>
      )}
    </div>
    </MotionConfig>
  );
}
