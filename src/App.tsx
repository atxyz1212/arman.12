import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { LiveLocationMap } from './components/LiveLocationMap';
import { CartDrawer, type CartEntry } from './components/CartDrawer';
import { AdminPanelModal } from './components/AdminPanelModal';
import {
  submitPublicInquiry,
  subscribePublicRestaurantData,
  type LiveRestaurantState,
} from './services/restaurantFirestore';
import { getWebsiteThemeById } from './data/themes';
import {
  FestivalGreetingRibbon,
  FestivalHeroAmbient,
} from './components/FestivalThemeLayer';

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
  const activeTheme = getWebsiteThemeById(settings.themeId);
  const themeAnimOn = settings.themeAnimationEnabled !== false;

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

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-white text-[#1E1B18] pb-20">
      {/* TOP THEMED HEADER WITH SCALLOPED WAVE BOTTOM */}
      <header
        style={{ backgroundColor: activeTheme.headerBg }}
        className="sticky top-0 z-40 text-white shadow-sm transition-colors duration-300"
      >
        <div className="max-w-5xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2 sm:gap-4">
          {/* Left Zone: Menu & Search */}
          <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setNavDrawerOpen(true)}
              className="p-2 rounded-lg hover:bg-white/15 transition-colors cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
              aria-label="Open navigation menu"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="p-2 rounded-lg hover:bg-white/15 transition-colors cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
              aria-label="Search menu"
            >
              <Search className="w-5 h-5" />
            </button>
          </div>

          {/* Center Zone: Stacked Brand Logo matching tmperfumehouse.com (5 taps to open Admin Panel) */}
          <button
            type="button"
            onClick={handleLogoTap}
            className="flex items-center gap-2 font-display font-extrabold tracking-tight text-white whitespace-nowrap min-w-0 cursor-pointer select-none touch-manipulation active:scale-[0.98] transition-all"
            aria-label={settings.name}
          >
            <span
              style={{ color: activeTheme.headerBg }}
              className="inline-flex flex-col items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-md bg-white font-black text-[10px] sm:text-[11px] leading-none tracking-tighter shrink-0 transition-colors"
            >
              {settings.shortName}
            </span>
            <span className="flex flex-col items-start text-left uppercase leading-[0.95] text-[11px] sm:text-xs font-extrabold tracking-wide">
              <span className="truncate max-w-[120px] sm:max-w-none">
                {settings.name.split(' ').slice(0, 2).join(' ') || settings.name}
              </span>
              {settings.name.split(' ').length > 2 && (
                <span className="truncate max-w-[120px] sm:max-w-none">
                  {settings.name.split(' ').slice(2).join(' ')}
                </span>
              )}
            </span>
          </button>

          {/* Right Zone: WhatsApp + Promo Speech Bubble + Order Bag */}
          <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0 relative">
            <motion.a
              whileHover={{ scale: 1.07 }}
              whileTap={{ scale: 0.93 }}
              href={whatsappDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="relative inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#22C55E] hover:bg-[#16A34A] text-white shadow-md ring-2 ring-white/25 transition-colors"
              aria-label="Chat or order on WhatsApp"
            >
              <MessageCircle className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            </motion.a>

            {settings.showPromoTag && settings.promoTag && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: [0, -3, 0] }}
                transition={{
                  opacity: { duration: 0.25 },
                  y: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' },
                }}
                style={{ color: activeTheme.headerBg }}
                className="absolute top-[42px] right-7 sm:right-9 z-50 bg-white text-[10px] font-bold italic px-2.5 py-0.5 rounded-md shadow-md border border-[#F3E8EA] whitespace-nowrap pointer-events-none"
              >
                <span
                  aria-hidden="true"
                  className="absolute -top-1 right-4 w-2 h-2 bg-white border-l border-t border-[#F3E8EA] rotate-45"
                />
                <span className="relative">{settings.promoTag}</span>
              </motion.div>
            )}

            {settings.enableWhatsappOrdering && (
              <motion.button
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={() => setCartOpen(true)}
                className="relative p-2 rounded-lg hover:bg-white/15 transition-colors cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
                aria-label="Open order bag"
              >
                <ShoppingBag className="w-5 h-5" />
                {totalCartItems > 0 && (
                  <motion.span
                    key={totalCartItems}
                    initial={{ scale: 0.6 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                    style={{ color: activeTheme.headerBg }}
                    className="absolute top-0.5 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-white text-[10px] font-bold flex items-center justify-center tabular-nums shadow"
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
              style={{ backgroundColor: activeTheme.headerSearchBg }}
              className="px-3 sm:px-4 border-t border-white/15 overflow-hidden"
            >
              <div className="max-w-5xl mx-auto flex items-center gap-2 py-2.5">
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

        {/* Characteristic scalloped wave bottom matching screenshot */}
        <div className="h-2.5 w-full crimson-wave-bottom" aria-hidden="true" />
      </header>

      {/* Festival Greeting Ribbon & Floating Ambient Motifs */}
      <FestivalGreetingRibbon theme={activeTheme} animationEnabled={themeAnimOn} />
      <FestivalHeroAmbient theme={activeTheme} animationEnabled={themeAnimOn} />

      {/* Optional Admin-Controlled Offer / Announcement Strip */}
      {settings.announcementEnabled && settings.announcementText && (
        <div className="bg-[#FFF8EB] border-b border-[#F3DFB8] text-[#7C2D12] px-3 py-1.5 text-center text-[11px] sm:text-xs font-semibold">
          {settings.announcementText}
        </div>
      )}

      <main id="top" className="relative z-20 max-w-5xl mx-auto px-3.5 sm:px-4 pt-5 space-y-10 sm:space-y-12">
        {/* HERO / VISIT SECTION */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch"
        >
          <div className="lg:col-span-6 relative group">
            {settings.warmLighting && (
              <div
                aria-hidden="true"
                className={`absolute -inset-2 rounded-3xl bg-gradient-to-br ${activeTheme.glowGradient} blur-xl pointer-events-none`}
              />
            )}
            <div
              className={`relative rounded-2xl overflow-hidden border bg-[#FAF9F7] aspect-[4/3] lg:aspect-auto lg:h-full min-h-[240px] ${
                settings.warmLighting
                  ? 'border-[#E7D8C5] shadow-[0_14px_35px_-12px_rgba(30,27,24,0.28)]'
                  : 'border-[#E6E2DD] shadow-sm'
              }`}
            >
              <DishImage
                src={settings.heroImage}
                alt={`${settings.name} Restaurant in ${settings.city}`}
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
              {settings.warmLighting && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#1E1B18]/25 via-transparent to-[#F59E0B]/10 pointer-events-none"
                />
              )}
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-center space-y-4">
            {/* Live Open / Closed Status Badge matching tmperfumehouse.com */}
            <div>
              <span
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                  settings.isOpen
                    ? 'bg-white border-[#E6E2DD] text-[#1E1B18]'
                    : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                }`}
              >
                <span className="relative flex h-2.5 w-2.5 items-center justify-center" aria-hidden="true">
                  {settings.isOpen && (
                    <motion.span
                      animate={{ scale: [1, 1.9, 1], opacity: [0.65, 0, 0.65] }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
                      className="absolute inline-flex h-full w-full rounded-full bg-[#16A34A]"
                    />
                  )}
                  <span
                    className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                      settings.isOpen ? 'bg-[#16A34A]' : 'bg-[#DC2626]'
                    }`}
                  />
                </span>
                <span>{settings.statusBadgeText}</span>
              </span>
            </div>

            <h1 className="font-display text-[32px] sm:text-4xl font-bold tracking-tight text-[#1E1B18] leading-[1.06] uppercase text-balance">
              {settings.heroHeadline}
            </h1>

            <p className="text-sm sm:text-[15px] text-[#47403A] leading-relaxed">
              {settings.heroSubtitle}
            </p>

            <div className="space-y-1.5 pt-1">
              <div className="flex items-start gap-2.5 text-sm font-medium text-[#1E1B18]">
                <MapPin className="w-4.5 h-4.5 text-[#C4122F] shrink-0 mt-0.5" />
                <span>{settings.address}</span>
              </div>
              <div className="pl-7 text-sm font-semibold text-[#1E1B18] tabular-nums">
                Phone:{' '}
                <a href={`tel:${cleanTel}`} className="hover:text-[#C4122F] underline decoration-[#D8D1C9]">
                  {settings.phone}
                </a>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 pt-1">
              <motion.a
                whileTap={{ scale: 0.97 }}
                href="#menu"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] bg-[#1E1B18] hover:bg-[#332E2A] text-white text-xs sm:text-sm font-semibold px-4 sm:px-5 py-2.5 rounded-xl transition-colors whitespace-nowrap"
              >
                <UtensilsCrossed className="w-4 h-4 shrink-0" />
                <span>Full Menu</span>
              </motion.a>
              <motion.a
                whileTap={{ scale: 0.97 }}
                href={whatsappDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] bg-[#22C55E] hover:bg-[#16A34A] text-white text-xs sm:text-sm font-semibold px-4 sm:px-5 py-2.5 rounded-xl transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>WhatsApp</span>
              </motion.a>
            </div>
          </div>
        </motion.section>

        {/* HOW TO REACH US — LIVE LOCATION SECTION (Exact tmperfumehouse.com position right after Hero) */}
        {settings.showLocationSection && (
        <motion.section
          id="location"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
          className="scroll-mt-20 space-y-4"
        >
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight uppercase text-[#1E1B18]">
              HOW TO REACH US
            </h2>
            <p className="text-sm text-[#6B6259] mt-0.5">
              Find us on the map.
            </p>
          </div>

          <LiveLocationMap
            latitude={settings.latitude}
            longitude={settings.longitude}
            storeName={settings.name}
            address={settings.address}
            mapsShareUrl={settings.mapsShareUrl}
          />

          {/* Numbered Direction Steps matching Screenshot 2 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="flex items-center gap-3.5 p-3.5 rounded-2xl border border-[#E6E2DD] bg-white hover:border-[#C7BFB3] transition-colors">
              <span className="w-7 h-7 rounded-full bg-[#1E1B18] text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                1
              </span>
              <p className="text-sm font-medium text-[#1E1B18]">{settings.landmarkStep1}</p>
            </div>

            <div className="flex items-start gap-3.5 p-3.5 rounded-2xl border border-[#E6E2DD] bg-white hover:border-[#C7BFB3] transition-colors">
              <span className="w-7 h-7 rounded-full bg-[#1E1B18] text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                2
              </span>
              <div>
                <p className="text-sm font-medium text-[#1E1B18]">{settings.landmarkStep2}</p>
                <p className="text-xs text-[#6B6259] mt-0.5 tabular-nums">
                  Lost? Call {settings.phone} and we will guide you.
                </p>
              </div>
            </div>
          </div>

          <div>
            <motion.a
              whileTap={{ scale: 0.97 }}
              href={settings.mapsShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-[#1E1B18] hover:bg-[#332E2A] text-white text-sm font-semibold px-6 py-3 rounded-xl transition-colors"
            >
              <Navigation className="w-4 h-4" />
              <span>Open in Google Maps</span>
            </motion.a>
          </div>
        </motion.section>
        )}

        {/* INSIDE THE RESTAURANT — GALLERY GRID (Exact tmperfumehouse.com position) */}
        {settings.showGallerySection && (
        <motion.section
          id="gallery"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
          className="scroll-mt-20 space-y-4"
        >
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight uppercase text-[#1E1B18]">
              INSIDE THE RESTAURANT
            </h2>
            <p className="text-sm text-[#6B6259] mt-0.5">A first look before you come.</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3.5">
            {gallery.map((gal, idx) => (
              <motion.div
                key={gal.id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.32, delay: Math.min(idx * 0.05, 0.25), ease: [0.16, 1, 0.3, 1] }}
                className="group relative aspect-square rounded-2xl overflow-hidden border border-[#E6E2DD] bg-[#FAF9F7]"
              >
                <DishImage
                  src={gal.image}
                  alt={gal.caption}
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
                <div className="absolute bottom-2.5 left-2.5 right-2.5 bg-white/90 backdrop-blur-sm rounded-xl px-2.5 sm:px-3 py-1.5 shadow-sm transition-transform duration-300 group-hover:-translate-y-0.5">
                  <p className="text-[11px] sm:text-xs font-semibold text-[#1E1B18] truncate">
                    {gal.caption}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.section>
        )}

        {/* RESTAURANT FEATURES / HIGHLIGHTS (Admin Controlled) */}
        {settings.showFeaturesSection && features.length > 0 && (
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {features.map((feat) => (
              <div
                key={feat.id}
                className={`p-3.5 sm:p-4 rounded-2xl border bg-[#FAF9F7] space-y-1.5 ${
                  settings.warmLighting
                    ? 'border-[#E9DFD3] shadow-[0_6px_20px_-10px_rgba(245,158,11,0.22)]'
                    : 'border-[#E6E2DD]'
                }`}
              >
                <div className="w-8 h-8 rounded-xl bg-white border border-[#E6E2DD] flex items-center justify-center">
                  {renderFeatureIcon(feat.icon)}
                </div>
                <h3 className="font-display font-bold text-xs sm:text-sm text-[#1E1B18]">
                  {feat.title}
                </h3>
                <p className="text-[11px] sm:text-xs text-[#5C534B] leading-relaxed">
                  {feat.description}
                </p>
              </div>
            ))}
          </section>
        )}

        {/* FULL INTERACTIVE MENU & WHATSAPP ORDERING */}
        {settings.showMenuSection && (
        <section id="menu" className="scroll-mt-20 space-y-4 sm:space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight uppercase text-[#1E1B18]">
                OUR FRESH MENU
              </h2>
              <p className="text-xs sm:text-sm text-[#6B6259] mt-0.5">
                Home-made style non-veg · Select dishes to add to your bag or tap WhatsApp to order.
              </p>
            </div>
            {totalCartItems > 0 && settings.enableWhatsappOrdering && (
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="inline-flex items-center gap-2 min-h-[40px] bg-[#1E1B18] text-white text-xs font-semibold px-4 py-2 rounded-xl hover:bg-[#332E2A] transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="tabular-nums">View Bag ({totalCartItems})</span>
              </button>
            )}
          </div>

          {/* Interactive Category Filter Bar */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-3.5 px-3.5 sm:mx-0 sm:px-0 pb-1">
            {['All', ...categories].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#1E1B18] text-white border-[#1E1B18]'
                    : 'bg-[#FAF9F7] text-[#47403A] border-[#E6E2DD] hover:border-[#1E1B18]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Menu Grid */}
          {filteredMenu.length === 0 ? (
            <div className="p-8 text-center rounded-2xl border border-[#E6E2DD] bg-[#FAF9F7]">
              <p className="font-semibold text-[#1E1B18]">No dishes match your search.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                }}
                className="mt-2 text-xs font-semibold text-[#C4122F] hover:underline cursor-pointer"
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
                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    className={`group rounded-2xl border border-[#E6E2DD] bg-white overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-1 hover:shadow-md shadow-sm ${
                      !item.isAvailable ? 'opacity-70' : ''
                    }`}
                  >
                    <div className="relative aspect-[4/3] bg-[#FAF9F7] overflow-hidden">
                      <DishImage
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                      {!item.isAvailable && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                          <span className="bg-white text-[#1E1B18] text-xs font-bold px-3 py-1.5 rounded-lg">
                            Currently Sold Out
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-1.5">
                        {/* Clean unboxed metadata with dot separators */}
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#6B6259]">
                          <span>{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.spiceLevel}</span>
                          {item.isBestseller && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#C4122F] font-semibold">Bestseller</span>
                            </>
                          )}
                        </div>

                        <h3 className="font-display font-bold text-base text-[#1E1B18] leading-snug">
                          {item.name}
                        </h3>

                        <p className="text-xs text-[#5C534B] leading-relaxed line-clamp-2">
                          {item.description}
                        </p>
                      </div>

                      <div className="space-y-3 pt-1">
                        {/* Portion Toggle + Price */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-baseline gap-1.5">
                            <span className="font-display text-lg font-bold text-[#1E1B18] tabular-nums">
                              ₹{unitPrice}
                            </span>
                            {item.portionLabel && !item.halfPrice && (
                              <span className="text-[11px] text-[#6B6259]">{item.portionLabel}</span>
                            )}
                          </div>

                          {item.halfPrice ? (
                            <div className="inline-flex items-center bg-[#FAF9F7] border border-[#E6E2DD] rounded-lg p-0.5 text-[11px] font-semibold">
                              <button
                                type="button"
                                onClick={() =>
                                  setPortionChoice((p) => ({ ...p, [item.id]: 'Half' }))
                                }
                                className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
                                  portion === 'Half'
                                    ? 'bg-[#1E1B18] text-white'
                                    : 'text-[#5C534B]'
                                }`}
                              >
                                Half
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setPortionChoice((p) => ({ ...p, [item.id]: 'Full' }))
                                }
                                className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
                                  portion === 'Full'
                                    ? 'bg-[#1E1B18] text-white'
                                    : 'text-[#5C534B]'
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
                              <div className="flex-1 min-h-[42px] inline-flex items-center justify-between bg-[#1E1B18] text-white rounded-xl px-2 py-1">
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
                                className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 bg-[#1E1B18] hover:bg-[#332E2A] disabled:opacity-40 text-white text-xs font-semibold py-2.5 px-3 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add to Order</span>
                              </button>
                            )}

                            <a
                              href={quickItemWaUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[42px] inline-flex items-center justify-center gap-1 bg-[#22C55E] hover:bg-[#16A34A] text-white text-xs font-semibold py-2.5 px-3 rounded-xl transition-colors whitespace-nowrap"
                              title="Order this item directly on WhatsApp"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>WhatsApp</span>
                            </a>
                          </div>
                        ) : (
                          <a
                            href={`tel:${cleanTel}`}
                            className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 bg-[#1E1B18] hover:bg-[#332E2A] text-white text-xs font-semibold py-2.5 px-3 rounded-xl transition-colors whitespace-nowrap"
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
          <section className="space-y-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight uppercase text-[#1E1B18]">
                GUEST REVIEWS
              </h2>
              <p className="text-xs sm:text-sm text-[#6B6259] mt-0.5">
                Loved by families and foodies across Sihor.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 rounded-2xl border border-[#E6E2DD] bg-[#FAF9F7] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm text-[#1E1B18]">
                      {rev.author}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D97706] tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-[#D97706]" />
                      {rev.rating}.0
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#47403A] leading-relaxed">
                    "{rev.comment}"
                  </p>
                  <p className="text-[11px] text-[#6B6259]">{rev.dateLabel}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* SEE YOU SOON DARK CARD (Matching Screenshot 2) */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          className={`relative overflow-hidden rounded-3xl text-white p-6 sm:p-8 space-y-4 shadow-sm ${
            settings.warmLighting
              ? `bg-gradient-to-br ${activeTheme.darkCardBg}`
              : 'bg-[#1E1B18]'
          }`}
        >
          {settings.warmLighting && (
            <div
              aria-hidden="true"
              className="absolute -top-16 -right-16 w-52 h-52 rounded-full bg-[#F59E0B]/15 blur-2xl pointer-events-none"
            />
          )}
          <div className="relative space-y-1">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight uppercase">
              SEE YOU SOON
            </h2>
            <p className="text-sm text-[#D6CFC7]">{settings.hoursSummary}</p>
          </div>

          <div className="relative flex flex-wrap items-center gap-3 pt-1">
            <motion.a
              whileTap={{ scale: 0.97 }}
              href={whatsappDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-[#22C55E] hover:bg-[#16A34A] text-white text-sm font-semibold px-6 py-3 rounded-xl transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp us</span>
            </motion.a>

            <motion.a
              whileTap={{ scale: 0.97 }}
              href={`tel:${cleanTel}`}
              className="inline-flex items-center justify-center gap-2 border border-white/35 hover:border-white text-white text-sm font-semibold px-6 py-3 rounded-xl transition-colors whitespace-nowrap"
            >
              <Phone className="w-4 h-4" />
              <span>Call</span>
            </motion.a>
          </div>
        </motion.section>

        {/* ZIGZAG DIVIDER & BRAND EDITORIAL FOOTER (Matching Screenshot 2) */}
        <footer className="pt-2 space-y-6">
          <div className="h-3 w-full zigzag-divider" aria-hidden="true" />

          <p className="text-sm sm:text-[15px] text-[#47403A] leading-relaxed max-w-3xl">
            {settings.brandStory}
          </p>

          {/* Expandable Accordions */}
          <div className="divide-y divide-[#E6E2DD] border-t border-b border-[#E6E2DD]">
            <div>
              <button
                type="button"
                onClick={() =>
                  setOpenAccordion((curr) => (curr === 'specialties' ? null : 'specialties'))
                }
                className="w-full py-4 flex items-center justify-between text-left font-medium text-sm text-[#1E1B18] cursor-pointer"
              >
                <span>Our Specialties</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#6B6259] transition-transform duration-200 ${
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
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="pb-4 text-xs sm:text-sm text-[#5C534B] leading-relaxed">
                      {settings.specialtiesText}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setOpenAccordion((curr) => (curr === 'hours' ? null : 'hours'))}
                className="w-full py-4 flex items-center justify-between text-left font-medium text-sm text-[#1E1B18] cursor-pointer"
              >
                <span>Opening Hours & Catering</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#6B6259] transition-transform duration-200 ${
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
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="pb-4 text-xs sm:text-sm text-[#5C534B] leading-relaxed">
                      {settings.hoursDetailsText}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Visit Dark Action Card matching Screenshot 2 */}
          <motion.a
            whileTap={{ scale: 0.99 }}
            href={settings.mapsShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center justify-between gap-4 rounded-2xl bg-[#1E1B18] hover:bg-[#2A2622] text-white p-4 transition-colors"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                style={{ backgroundColor: activeTheme.accentColor }}
                className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105"
              >
                <MapPin className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <p className="font-display font-bold text-sm sm:text-base truncate">
                  {settings.footerCardTitle}
                </p>
                <p className="text-xs text-[#C7BFB3] truncate">{settings.footerCardSubtitle}</p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-[#C7BFB3] shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
          </motion.a>

          {/* Inquiry / Bulk Order / Issue Accordion matching Screenshot 2 */}
          <div className="rounded-2xl bg-[#F4F1EC] border border-[#E6E2DD] overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenAccordion((curr) => (curr === 'issue' ? null : 'issue'))}
              className="w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-full bg-[#1E1B18] text-white flex items-center justify-center shrink-0">
                  <HelpCircle className="w-4 h-4" />
                </span>
                <span className="text-sm font-medium text-[#1E1B18]">
                  Bulk party order or feedback?
                </span>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-[#6B6259] transition-transform duration-200 ${
                  openAccordion === 'issue' ? 'rotate-180' : ''
                }`}
              />
            </button>

            <AnimatePresence initial={false}>
              {openAccordion === 'issue' && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-4 pt-1 border-t border-[#E6E2DD]">
                    {inqSent ? (
                      <div className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-xs rounded-xl p-3 mt-2">
                        Thank you! Your message has been sent to {settings.name}. For faster reply, message us on WhatsApp.
                      </div>
                    ) : (
                      <form onSubmit={handleSubmitInquiry} className="space-y-2.5 mt-2">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            required
                            value={inqName}
                            onChange={(e) => setInqName(e.target.value)}
                            placeholder="Your Name *"
                            className="px-3 py-2 text-xs rounded-lg border border-[#D8D1C9] bg-white"
                          />
                          <input
                            type="tel"
                            value={inqPhone}
                            onChange={(e) => setInqPhone(e.target.value)}
                            placeholder="Phone Number"
                            className="px-3 py-2 text-xs rounded-lg border border-[#D8D1C9] bg-white"
                          />
                        </div>
                        <textarea
                          rows={2}
                          required
                          value={inqMessage}
                          onChange={(e) => setInqMessage(e.target.value)}
                          placeholder="Write your bulk catering inquiry or feedback..."
                          className="w-full px-3 py-2 text-xs rounded-lg border border-[#D8D1C9] bg-white resize-none"
                        />
                        <button
                          type="submit"
                          disabled={inqSending}
                          className="bg-[#1E1B18] hover:bg-[#332E2A] text-white text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer"
                        >
                          {inqSending ? 'Sending...' : 'Send Message'}
                        </button>
                      </form>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Quiet Footer Credits */}
          <div className="pt-2 pb-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6B6259] text-center sm:text-left">
            <p>© {new Date().getFullYear()} {settings.name} · {settings.city}</p>
            <p className="tabular-nums">{settings.address}</p>
          </div>
        </footer>
      </main>

      {/* STICKY BOTTOM 3-BUTTON ACTION BAR (Matching Screenshot 1 & 2) */}
      {settings.showStickyBar && (
      <div className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-sm border-t border-[#E6E2DD] px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <div className="max-w-5xl mx-auto grid grid-cols-3 gap-2">
          <motion.a
            whileTap={{ scale: 0.96 }}
            href={settings.mapsShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] bg-[#1E1B18] hover:bg-[#332E2A] text-white text-xs sm:text-sm font-semibold py-2.5 px-2 sm:px-3 rounded-xl transition-colors whitespace-nowrap"
          >
            <Navigation className="w-3.5 h-3.5 sm:hidden shrink-0" />
            <span>Directions</span>
          </motion.a>

          <motion.a
            whileTap={{ scale: 0.96 }}
            href={`tel:${cleanTel}`}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] bg-white hover:bg-[#FAF9F7] text-[#1E1B18] border border-[#D8D1C9] text-xs sm:text-sm font-semibold py-2.5 px-2 sm:px-3 rounded-xl transition-colors whitespace-nowrap"
          >
            <Phone className="w-3.5 h-3.5 sm:hidden shrink-0" />
            <span>Call</span>
          </motion.a>

          {totalCartItems > 0 && settings.enableWhatsappOrdering ? (
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] bg-[#22C55E] hover:bg-[#16A34A] text-white text-xs sm:text-sm font-semibold py-2.5 px-2 sm:px-3 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5 sm:hidden shrink-0" />
              <span className="tabular-nums">WhatsApp ({totalCartItems})</span>
            </motion.button>
          ) : (
            <motion.a
              whileTap={{ scale: 0.96 }}
              href={whatsappDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] bg-[#22C55E] hover:bg-[#16A34A] text-white text-xs sm:text-sm font-semibold py-2.5 px-2 sm:px-3 rounded-xl transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5 sm:hidden shrink-0" />
              <span>WhatsApp</span>
            </motion.a>
          )}
        </div>
      </div>
      )}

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
              className="w-[82vw] max-w-xs bg-white h-full shadow-2xl flex flex-col justify-between p-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-[#E6E2DD] pb-3">
                  <span className="font-display font-bold text-base text-[#C4122F]">
                    {settings.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setNavDrawerOpen(false)}
                    className="p-2 rounded-lg hover:bg-[#FAF9F7] cursor-pointer"
                    aria-label="Close navigation menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="flex flex-col space-y-1.5 text-sm font-semibold text-[#1E1B18]">
                  <a
                    href="#top"
                    onClick={() => setNavDrawerOpen(false)}
                    className="px-3 py-3 rounded-xl hover:bg-[#FAF9F7]"
                  >
                    Store Overview
                  </a>
                  <a
                    href="#location"
                    onClick={() => setNavDrawerOpen(false)}
                    className="px-3 py-3 rounded-xl hover:bg-[#FAF9F7]"
                  >
                    Live Location & Map
                  </a>
                  <a
                    href="#gallery"
                    onClick={() => setNavDrawerOpen(false)}
                    className="px-3 py-3 rounded-xl hover:bg-[#FAF9F7]"
                  >
                    Inside the Restaurant
                  </a>
                  <a
                    href="#menu"
                    onClick={() => setNavDrawerOpen(false)}
                    className="px-3 py-3 rounded-xl hover:bg-[#FAF9F7]"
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
                      className="text-left px-3 py-3 rounded-xl hover:bg-[#FAF9F7] cursor-pointer"
                    >
                      Order Bag ({totalCartItems})
                    </button>
                  )}
                </nav>
              </div>

              <div className="space-y-2 pt-4 border-t border-[#E6E2DD] text-xs text-[#6B6259]">
                <p className="font-semibold text-[#1E1B18]">{settings.phone}</p>
                <p>{settings.address}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* WHATSAPP CART DRAWER */}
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

      {/* FULL CONTROL ADMIN PANEL */}
      <AdminPanelModal
        open={adminOpen}
        onClose={() => setAdminOpen(false)}
        publicData={data}
        onDataSaved={handleDataSaved}
        onResetDefaults={handleResetDefaults}
      />
    </div>
    </MotionConfig>
  );
}
