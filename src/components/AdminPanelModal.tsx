import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  Check,
  Cloud,
  Eye,
  EyeOff,
  Image as ImageIcon,
  KeyRound,
  Layers,
  LocateFixed,
  LogOut,
  MapPin,
  MessageSquare,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Trash2,
  Upload,
  Utensils,
  X,
} from 'lucide-react';
import {
  DEFAULT_RESTAURANT_DATA,
  GENERATED_IMAGES,
  type CustomerReview,
  type FeatureHighlight,
  type GalleryItem,
  type MenuItem,
  type RestaurantData,
} from '../data/defaultRestaurantData';
import { DishImage } from './DishImage';
import { compressImageFile } from '../utils/imageUpload';
import { auth, googleProvider } from '../firebase';
import {
  OWNER_EMAIL,
  isAuthorizedAdminUser,
  loadAdminPrivateState,
  saveRestaurantToFirestore,
  updateInquiryStatusInFirestore,
} from '../services/restaurantFirestore';

import {
  WEBSITE_THEMES,
  getWebsiteThemeById,
  type ThemeCategory,
} from '../data/themes';

interface AdminPanelModalProps {
  open: boolean;
  onClose: () => void;
  publicData: RestaurantData;
  onDataSaved: (updated: RestaurantData) => void;
  onResetDefaults: (pin: string) => Promise<RestaurantData | null>;
}

type AdminTab = 'menu' | 'themes' | 'store' | 'features' | 'location' | 'gallery' | 'inquiries';

const PHOTO_PRESETS = [
  { label: 'Mutton', url: GENERATED_IMAGES.muttonCurry },
  { label: 'Jhinga', url: GENERATED_IMAGES.jhingaPrawns },
  { label: 'Machhi', url: GENERATED_IMAGES.machhiFish },
  { label: 'Chicken Masala', url: GENERATED_IMAGES.butterChicken },
  { label: 'Chicken Biryani', url: GENERATED_IMAGES.chickenBiryani },
  { label: 'Leg Piece', url: GENERATED_IMAGES.tandooriGrill },
  { label: 'Chicken Dana', url: GENERATED_IMAGES.crispyFried },
  { label: 'Rotla & Roti', url: GENERATED_IMAGES.bajraRotlaRoti },
  { label: 'Chhaas & Papad', url: GENERATED_IMAGES.chhaasPapad },
  { label: 'Storefront', url: GENERATED_IMAGES.heroStorefront },
  { label: 'Dining Counter', url: GENERATED_IMAGES.diningCounter },
];

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  open,
  onClose,
  publicData,
  onDataSaved,
  onResetDefaults,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [showLoginPin, setShowLoginPin] = useState(false);
  const [activePin, setActivePin] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const [draft, setDraft] = useState<RestaurantData | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('menu');
  const [themeCategoryFilter, setThemeCategoryFilter] = useState<'All' | ThemeCategory>('All');
  const [saving, setSaving] = useState(false);
  const [saveBanner, setSaveBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // New category input
  const [newCategory, setNewCategory] = useState('');

  // Editing / creating menu item state
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isNewItem, setIsNewItem] = useState(false);

  // New gallery item
  const [newGalCaption, setNewGalCaption] = useState('');
  const [newGalImage, setNewGalImage] = useState(GENERATED_IMAGES.muttonCurry);

  // New feature highlight
  const [newFeatTitle, setNewFeatTitle] = useState('');
  const [newFeatDesc, setNewFeatDesc] = useState('');
  const [newFeatIcon, setNewFeatIcon] = useState<FeatureHighlight['icon']>('sparkles');

  // New review
  const [newRevAuthor, setNewRevAuthor] = useState('');
  const [newRevComment, setNewRevComment] = useState('');
  const [newRevRating, setNewRevRating] = useState(5);

  // Change PIN inputs
  const [newPinValue, setNewPinValue] = useState('');
  const [confirmPinValue, setConfirmPinValue] = useState('');
  const [showNewPin, setShowNewPin] = useState(false);

  // Firebase Google Auth & Cloud Sync state
  const [cloudUser, setCloudUser] = useState<User | null>(auth.currentUser);
  const [isCloudAdmin, setIsCloudAdmin] = useState(false);
  const [cloudPin, setCloudPin] = useState<string | null>(null);
  const [connectingCloud, setConnectingCloud] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCloudUser(user);
      const authorized = await isAuthorizedAdminUser(user);
      setIsCloudAdmin(authorized);
      if (authorized) {
        try {
          const priv = await loadAdminPrivateState();
          if (priv.adminPin) {
            setCloudPin(priv.adminPin);
          }
          setDraft((curr) =>
            curr
              ? {
                  ...curr,
                  settings: {
                    ...curr.settings,
                    ...(priv.adminPin ? { adminPin: priv.adminPin } : {}),
                  },
                  inquiries: priv.inquiries,
                }
              : curr
          );
        } catch {
          // Non-fatal if inquiries/private haven't been created yet
        }
      } else {
        setCloudPin(null);
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!open) {
      setAuthError(null);
      setSaveBanner(null);
      setErrorBanner(null);
    }
  }, [open]);

  if (!open) return null;

  const normalizeData = (raw: Partial<RestaurantData>): RestaurantData => ({
    settings: {
      ...DEFAULT_RESTAURANT_DATA.settings,
      ...(raw.settings || {}),
      themeId: raw.settings?.themeId || DEFAULT_RESTAURANT_DATA.settings.themeId,
      themeAnimationEnabled:
        raw.settings?.themeAnimationEnabled ?? DEFAULT_RESTAURANT_DATA.settings.themeAnimationEnabled,
    },
    categories: Array.isArray(raw.categories) ? raw.categories : DEFAULT_RESTAURANT_DATA.categories,
    menu: Array.isArray(raw.menu) ? raw.menu : DEFAULT_RESTAURANT_DATA.menu,
    gallery: Array.isArray(raw.gallery) ? raw.gallery : DEFAULT_RESTAURANT_DATA.gallery,
    features: Array.isArray(raw.features) ? raw.features : DEFAULT_RESTAURANT_DATA.features,
    reviews: Array.isArray(raw.reviews) ? raw.reviews : DEFAULT_RESTAURANT_DATA.reviews,
    inquiries: Array.isArray(raw.inquiries) ? raw.inquiries : [],
  });

  const formatGoogleAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/popup-blocked') {
      return 'Sign-in popup was blocked by your browser. Please allow popups and tap Connect again.';
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return 'Google sign-in was cancelled. Please sign in to publish live changes.';
    }
    if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return `Please add "${host}" in Firebase Console → Authentication → Settings → Authorized domains, then tap Connect again.`;
    }
    return err instanceof Error ? err.message : 'Google sign-in failed. Please try again.';
  };

  const connectOwnerGoogle = async (unlockOnSuccess = false): Promise<User | null> => {
    setConnectingCloud(true);
    setAuthError(null);
    setErrorBanner(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const authorized = await isAuthorizedAdminUser(cred.user);
      setCloudUser(cred.user);
      setIsCloudAdmin(authorized);

      if (!authorized) {
        const msg = `Signed in as ${cred.user.email || 'another account'}. Please sign in with the owner Google account (${OWNER_EMAIL}) to publish changes live to everyone.`;
        setAuthError(msg);
        setErrorBanner(msg);
        return null;
      }

      const priv = await loadAdminPrivateState().catch(() => ({
        adminPin: undefined,
        inquiries: [] as RestaurantData['inquiries'],
      }));
      const effectivePin = priv.adminPin || publicData.settings.adminPin || '7891';
      if (priv.adminPin) {
        setCloudPin(priv.adminPin);
      }

      if (unlockOnSuccess) {
        const unlockedData = normalizeData({
          ...publicData,
          settings: { ...publicData.settings, adminPin: effectivePin },
          inquiries: priv.inquiries,
        });
        setActivePin(effectivePin);
        setDraft(structuredClone(unlockedData));
        setPinInput('');
        setSaveBanner('Signed in & live cloud sync connected');
      } else {
        setDraft((curr) =>
          curr
            ? {
                ...curr,
                inquiries: priv.inquiries.length > 0 ? priv.inquiries : curr.inquiries,
              }
            : curr
        );
        setSaveBanner('Google Cloud Sync connected! Tap Save or Sync to publish live.');
      }

      return cred.user;
    } catch (err) {
      const msg = formatGoogleAuthError(err);
      setAuthError(msg);
      setErrorBanner(msg);
      return null;
    } finally {
      setConnectingCloud(false);
    }
  };

  const extractReadableError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err || 'Unknown error');
    try {
      const parsed = JSON.parse(raw) as { error?: string; path?: string };
      if (parsed && parsed.error) {
        return parsed.path ? `${parsed.error} (${parsed.path})` : parsed.error;
      }
    } catch {
      // Not JSON
    }
    return raw;
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const enteredPin = pinInput.trim();
    if (!enteredPin) return;

    setVerifying(true);
    setAuthError(null);
    try {
      let expectedPin = (cloudPin || publicData.settings.adminPin || '7891').trim();
      let loadedInquiries = publicData.inquiries || [];

      if (isCloudAdmin) {
        const priv = await loadAdminPrivateState().catch(() => null);
        if (priv?.adminPin) {
          expectedPin = priv.adminPin;
          setCloudPin(priv.adminPin);
        }
        if (priv?.inquiries) {
          loadedInquiries = priv.inquiries;
        }
      }

      if (enteredPin === expectedPin) {
        const localData = normalizeData({
          ...publicData,
          settings: { ...publicData.settings, adminPin: expectedPin },
          inquiries: loadedInquiries,
        });
        setActivePin(expectedPin);
        setDraft(structuredClone(localData));
        setNewPinValue('');
        setConfirmPinValue('');
        setPinInput('');
        return;
      }

      // Secondary fallback: verify against local dev server if PIN was changed there earlier
      try {
        const res = await fetch('/api/admin/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin: enteredPin }),
        });
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const json = await res.json();
          if (json.ok && json.data) {
            const serverData = normalizeData(json.data as RestaurantData);
            setActivePin(serverData.settings.adminPin || enteredPin);
            setDraft(structuredClone(serverData));
            onDataSaved(serverData);
            setNewPinValue('');
            setConfirmPinValue('');
            setPinInput('');
            return;
          }
        }
      } catch {
        // Static host: no /api/admin/verify endpoint
      }

      setAuthError('Incorrect Admin Password / PIN');
    } finally {
      setVerifying(false);
    }
  };

  const persistDraft = async (
    nextDraft: RestaurantData,
    message = 'Changes saved live',
    _pinOverride?: string
  ): Promise<boolean> => {
    setSaving(true);
    setSaveBanner(null);
    setErrorBanner(null);

    // Always keep local draft updated so edits are never lost
    setActivePin(nextDraft.settings.adminPin);
    onDataSaved(nextDraft);

    try {
      let activeCloudUser = isCloudAdmin && (cloudUser || auth.currentUser)
        ? cloudUser || auth.currentUser
        : null;

      if (!activeCloudUser) {
        activeCloudUser = await connectOwnerGoogle(false);
      }

      if (!activeCloudUser) {
        setErrorBanner((prev) =>
          prev ||
          'Saved on this phone only. Tap "Connect Google Cloud Sync" above with aadilxyz720@gmail.com so everyone sees your changes.'
        );
        return false;
      }

      await saveRestaurantToFirestore(nextDraft, activeCloudUser.uid);
      setCloudPin(nextDraft.settings.adminPin);
      setSaveBanner(`${message} · Live for all visitors!`);
      return true;
    } catch (err) {
      const msg = extractReadableError(err);
      if (msg.includes('Quota exceeded')) {
        setErrorBanner('Daily cloud database quota exceeded. Please try again tomorrow.');
      } else {
        setErrorBanner(`Cloud sync failed: ${msg}`);
      }
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleImageFileChange = async (
    file: File | undefined,
    onLoaded: (dataUrl: string) => void
  ) => {
    if (!file) return;
    setUploadingImage(true);
    setErrorBanner(null);
    try {
      const compressed = await compressImageFile(file, 760, 0.74);
      onLoaded(compressed);
      setSaveBanner('Photo loaded! Tap Save / Update to publish live for everyone.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to process photo.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleOpenNewDish = () => {
    if (!draft) return;
    setIsNewItem(true);
    setEditingItem({
      id: `item-${Date.now()}`,
      name: '',
      category: draft.categories[0] || 'Non-Veg Specials',
      price: 200,
      halfPrice: undefined,
      portionLabel: 'Half / Full',
      description: '',
      image: GENERATED_IMAGES.muttonCurry,
      spiceLevel: 'Medium',
      isBestseller: false,
      isAvailable: true,
    });
  };

  const handleSaveDish = () => {
    if (!draft || !editingItem) return;
    if (!editingItem.name.trim()) {
      setErrorBanner('Please enter a Dish Name before saving.');
      return;
    }
    const cleanedItem: MenuItem = {
      ...editingItem,
      name: editingItem.name.trim(),
      description: editingItem.description.trim(),
      price: Number(editingItem.price) || 0,
      halfPrice:
        editingItem.halfPrice && Number(editingItem.halfPrice) > 0
          ? Number(editingItem.halfPrice)
          : undefined,
    };

    const nextMenu = isNewItem
      ? [cleanedItem, ...draft.menu]
      : draft.menu.map((m) => (m.id === cleanedItem.id ? cleanedItem : m));

    const nextDraft = { ...draft, menu: nextMenu };
    setDraft(nextDraft);
    setEditingItem(null);
    setIsNewItem(false);
    void persistDraft(nextDraft, isNewItem ? 'New dish added to live menu' : 'Dish updated');
  };

  const handleDeleteDish = (id: string) => {
    if (!draft) return;
    const nextDraft = { ...draft, menu: draft.menu.filter((m) => m.id !== id) };
    setDraft(nextDraft);
    void persistDraft(nextDraft, 'Dish removed from menu');
  };

  const handleToggleDishFlag = (id: string, field: 'isAvailable' | 'isBestseller') => {
    if (!draft) return;
    const nextDraft = {
      ...draft,
      menu: draft.menu.map((m) => (m.id === id ? { ...m, [field]: !m[field] } : m)),
    };
    setDraft(nextDraft);
    void persistDraft(nextDraft, 'Menu updated');
  };

  const handleAddCategory = () => {
    if (!draft || !newCategory.trim()) return;
    const cat = newCategory.trim();
    if (draft.categories.includes(cat)) {
      setNewCategory('');
      return;
    }
    const nextDraft = { ...draft, categories: [...draft.categories, cat] };
    setDraft(nextDraft);
    setNewCategory('');
    void persistDraft(nextDraft, 'Category added');
  };

  const handleDeleteCategory = (cat: string) => {
    if (!draft || draft.categories.length <= 1) return;
    const nextDraft = {
      ...draft,
      categories: draft.categories.filter((c) => c !== cat),
    };
    setDraft(nextDraft);
    void persistDraft(nextDraft, 'Category removed');
  };

  const handleDetectStoreCoords = () => {
    if (!draft || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextDraft = {
          ...draft,
          settings: {
            ...draft.settings,
            latitude: Number(pos.coords.latitude.toFixed(6)),
            longitude: Number(pos.coords.longitude.toFixed(6)),
          },
        };
        setDraft(nextDraft);
        setSaveBanner('Detected device GPS coordinates — click Save Location Settings to publish.');
      },
      () => {
        setErrorBanner('Could not access GPS permission. You can enter coordinates manually.');
      }
    );
  };

  const handleAddGallery = () => {
    if (!draft) return;
    if (!newGalCaption.trim()) {
      setErrorBanner('Please enter a caption for the gallery photo.');
      return;
    }
    const newItem: GalleryItem = {
      id: `gal-${Date.now()}`,
      caption: newGalCaption.trim(),
      image: newGalImage.trim() || GENERATED_IMAGES.diningCounter,
    };
    const nextDraft = { ...draft, gallery: [...draft.gallery, newItem] };
    setDraft(nextDraft);
    setNewGalCaption('');
    void persistDraft(nextDraft, 'Gallery photo added');
  };

  const handleDeleteGallery = (id: string) => {
    if (!draft) return;
    const nextDraft = { ...draft, gallery: draft.gallery.filter((g) => g.id !== id) };
    setDraft(nextDraft);
    void persistDraft(nextDraft, 'Gallery photo removed');
  };

  const handleAddFeature = () => {
    if (!draft) return;
    if (!newFeatTitle.trim()) {
      setErrorBanner('Please enter a feature title.');
      return;
    }
    const newFeature: FeatureHighlight = {
      id: `feat-${Date.now()}`,
      title: newFeatTitle.trim(),
      description: newFeatDesc.trim() || 'Freshly served at Arman Chicken Point.',
      icon: newFeatIcon,
    };
    const nextDraft = { ...draft, features: [...draft.features, newFeature] };
    setDraft(nextDraft);
    setNewFeatTitle('');
    setNewFeatDesc('');
    void persistDraft(nextDraft, 'Website feature added');
  };

  const handleDeleteFeature = (id: string) => {
    if (!draft) return;
    const nextDraft = { ...draft, features: draft.features.filter((f) => f.id !== id) };
    setDraft(nextDraft);
    void persistDraft(nextDraft, 'Website feature removed');
  };

  const handleAddReview = () => {
    if (!draft) return;
    if (!newRevAuthor.trim() || !newRevComment.trim()) {
      setErrorBanner('Please enter customer name and review comment.');
      return;
    }
    const review: CustomerReview = {
      id: `rev-${Date.now()}`,
      author: newRevAuthor.trim(),
      rating: newRevRating,
      comment: newRevComment.trim(),
      dateLabel: 'Verified Guest',
    };
    const nextDraft = { ...draft, reviews: [review, ...draft.reviews] };
    setDraft(nextDraft);
    setNewRevAuthor('');
    setNewRevComment('');
    void persistDraft(nextDraft, 'Customer review added');
  };

  const handleDeleteReview = (id: string) => {
    if (!draft) return;
    const nextDraft = { ...draft, reviews: draft.reviews.filter((r) => r.id !== id) };
    setDraft(nextDraft);
    void persistDraft(nextDraft, 'Review removed');
  };

  const handleUpdatePin = async () => {
    if (!draft) return;
    const cleanNew = newPinValue.trim();
    const cleanConfirm = confirmPinValue.trim();
    setErrorBanner(null);

    if (cleanNew.length < 4) {
      setErrorBanner('New Password / PIN must be at least 4 characters.');
      return;
    }
    if (cleanConfirm && cleanNew !== cleanConfirm) {
      setErrorBanner('New Password and Confirm Password do not match.');
      return;
    }

    const oldPin = activePin || draft.settings.adminPin;
    const nextDraft: RestaurantData = {
      ...draft,
      settings: {
        ...draft.settings,
        adminPin: cleanNew,
      },
    };
    setDraft(nextDraft);
    const ok = await persistDraft(nextDraft, 'Admin Password / PIN updated successfully', oldPin);
    if (ok) {
      setActivePin(cleanNew);
      setNewPinValue('');
      setConfirmPinValue('');
    }
  };

  const handleResetAll = async () => {
    const resetData = await onResetDefaults(activePin || DEFAULT_RESTAURANT_DATA.settings.adminPin);
    if (resetData) {
      const normalized = normalizeData(resetData);
      setDraft(structuredClone(normalized));
      setActivePin(normalized.settings.adminPin);
      setNewPinValue('');
      setConfirmPinValue('');
      await persistDraft(normalized, 'Restored default restaurant settings and menu');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-0 sm:p-4">
      <div
        className="w-full h-dvh sm:h-[90vh] sm:max-w-4xl bg-white sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Admin Control Panel"
      >
        {/* Top bar */}
        <div className="bg-[#1E1B18] text-white px-4 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck className="w-5 h-5 text-[#22C55E] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-lg font-bold leading-tight truncate">
                Admin Control Panel
              </h2>
              <p className="text-[11px] sm:text-xs text-[#C7BFB3] truncate">
                Full control: photos, menu, features, location & password
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {draft && (
              <button
                type="button"
                onClick={() => {
                  setActivePin(null);
                  setDraft(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Lock</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
              aria-label="Close admin panel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Locked PIN Login View */}
        {!draft ? (
          <div className="flex-1 flex items-center justify-center p-4 sm:p-6 bg-[#FAF9F7] overflow-y-auto">
            <form
              onSubmit={handleUnlock}
              className="w-full max-w-sm bg-white border border-[#E6E2DD] rounded-2xl p-5 sm:p-6 shadow-sm space-y-4"
            >
              <div className="w-12 h-12 rounded-xl bg-[#FDF2F4] text-[#C4122F] flex items-center justify-center mx-auto">
                <KeyRound className="w-6 h-6" />
              </div>
              <div className="text-center">
                <h3 className="font-display text-xl font-bold text-[#1E1B18]">Owner Access</h3>
                <p className="text-xs text-[#6B6259] mt-1">
                  Enter your Admin Password or sign in with your owner Google account.
                </p>
              </div>

              <div>
                <label htmlFor="admin-pin-input" className="block text-xs font-semibold text-[#47403A] mb-1">
                  Admin Password / PIN
                </label>
                <div className="relative">
                  <input
                    id="admin-pin-input"
                    type={showLoginPin ? 'text' : 'password'}
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="Enter Password or PIN"
                    autoFocus
                    autoComplete="current-password"
                    className="w-full pl-3.5 pr-11 py-3 text-base sm:text-sm rounded-xl border border-[#D8D1C9] focus:outline-none focus:border-[#C4122F]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPin((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#6B6259] hover:text-[#1E1B18] cursor-pointer"
                    aria-label={showLoginPin ? 'Hide password' : 'Show password'}
                  >
                    {showLoginPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {authError && (
                <p className="text-xs text-[#C4122F] bg-[#FDF2F4] border border-[#FBCFE8] px-3 py-2 rounded-lg">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={verifying || !pinInput.trim()}
                className="w-full min-h-[44px] bg-[#C4122F] hover:bg-[#A50E27] disabled:opacity-50 text-white font-semibold py-2.5 px-4 rounded-xl transition-colors cursor-pointer"
              >
                {verifying ? 'Verifying...' : 'Unlock Admin Panel'}
              </button>

              <div className="relative py-1 flex items-center justify-center">
                <div className="border-t border-[#E6E2DD] w-full" />
                <span className="bg-white px-2 text-[11px] font-medium text-[#8C8177] shrink-0">
                  or
                </span>
                <div className="border-t border-[#E6E2DD] w-full" />
              </div>

              <button
                type="button"
                disabled={connectingCloud}
                onClick={() => void connectOwnerGoogle(true)}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#1E1B18] hover:bg-[#332E2A] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold py-2.5 px-4 rounded-xl transition-colors cursor-pointer"
              >
                <Cloud className="w-4 h-4 text-[#22C55E]" />
                <span>
                  {connectingCloud ? 'Connecting Google...' : 'Unlock with Owner Google Account'}
                </span>
              </button>
            </form>
          </div>
        ) : (
          <>
            {/* Live Cloud Sync Status Strip */}
            <div
              className={`px-4 sm:px-5 py-2.5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0 text-xs ${
                isCloudAdmin
                  ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                  : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Cloud className="w-4 h-4 shrink-0" />
                <span className="font-semibold truncate">
                  {isCloudAdmin
                    ? `Live Cloud Sync Active (${cloudUser?.email || OWNER_EMAIL}) · Everyone sees updates`
                    : cloudUser
                      ? `Signed in as ${cloudUser.email || 'visitor'} (Not owner). Sign in with ${OWNER_EMAIL} to publish live.`
                      : 'Connect Google Cloud Sync so every dish, price & photo shows up for everyone'}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {isCloudAdmin ? (
                  <>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        void persistDraft(draft, 'All menu, photos & store details synced live')
                      }
                      className="px-3 py-1.5 rounded-lg bg-[#065F46] hover:bg-[#047857] text-white font-semibold cursor-pointer whitespace-nowrap"
                    >
                      {saving ? 'Syncing...' : 'Sync All Live'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void signOut(auth)}
                      className="px-2.5 py-1.5 rounded-lg bg-white/80 hover:bg-white text-[#065F46] border border-[#A7F3D0] font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Switch Account
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={connectingCloud}
                    onClick={() => void connectOwnerGoogle(false)}
                    className="px-3 py-1.5 rounded-lg bg-[#1E1B18] hover:bg-[#332E2A] text-white font-semibold cursor-pointer whitespace-nowrap"
                  >
                    {connectingCloud ? 'Connecting...' : 'Connect Google Cloud Sync'}
                  </button>
                )}
              </div>
            </div>
            {/* Navigation Tabs */}
            <div className="border-b border-[#E6E2DD] bg-[#FAF9F7] px-3 sm:px-4 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
              {(
                [
                  { id: 'menu', label: 'Menu & Dishes', icon: Utensils },
                  { id: 'themes', label: 'Festival Themes', icon: Palette },
                  { id: 'store', label: 'Store & Photo', icon: Store },
                  { id: 'features', label: 'Website Features', icon: Layers },
                  { id: 'location', label: 'Live Location', icon: MapPin },
                  { id: 'gallery', label: 'Gallery Photos', icon: ImageIcon },
                  { id: 'inquiries', label: 'Password & Inbox', icon: Settings },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    activeTab === id
                      ? 'bg-[#1E1B18] text-white'
                      : 'text-[#5C534B] hover:bg-white hover:text-[#1E1B18]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                  {id === 'inquiries' && draft.inquiries.filter((i) => i.status === 'New').length > 0 && (
                    <span className="ml-1 bg-[#C4122F] text-white text-[10px] px-1.5 py-0.5 rounded-full tabular-nums">
                      {draft.inquiries.filter((i) => i.status === 'New').length}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {saveBanner && (
              <div className="bg-[#ECFDF5] border-b border-[#A7F3D0] text-[#065F46] px-4 sm:px-5 py-2 text-xs font-medium flex items-center justify-between gap-2 shrink-0">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{saveBanner}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSaveBanner(null)}
                  className="text-[#065F46] hover:underline cursor-pointer shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}

            {errorBanner && (
              <div className="bg-[#FEF2F2] border-b border-[#FECACA] text-[#991B1B] px-4 sm:px-5 py-2 text-xs font-medium flex items-center justify-between gap-2 shrink-0">
                <span>{errorBanner}</span>
                <button
                  type="button"
                  onClick={() => setErrorBanner(null)}
                  className="text-[#991B1B] hover:underline cursor-pointer shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Main Admin Scroll Area */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6">
              {/* TAB 1: MENU & DISHES */}
              {activeTab === 'menu' && (
                <div className="space-y-6">
                  {/* Categories Manager */}
                  <div className="p-4 rounded-xl border border-[#E6E2DD] bg-[#FAF9F7] space-y-3">
                    <h3 className="font-display text-sm font-bold text-[#1E1B18]">Menu Categories</h3>
                    <div className="flex flex-wrap gap-2">
                      {draft.categories.map((cat) => (
                        <div
                          key={cat}
                          className="inline-flex items-center gap-1.5 bg-white border border-[#D8D1C9] rounded-lg px-2.5 py-1 text-xs font-medium text-[#1E1B18]"
                        >
                          <span>{cat}</span>
                          {draft.categories.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleDeleteCategory(cat)}
                              className="text-[#8C8177] hover:text-[#C4122F] cursor-pointer"
                              aria-label={`Remove category ${cat}`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                        placeholder="Add new category (e.g. Cold Drinks)"
                        className="flex-1 px-3 py-2 text-base sm:text-xs rounded-lg border border-[#D8D1C9] bg-white focus:outline-none focus:border-[#1E1B18]"
                      />
                      <button
                        type="button"
                        onClick={handleAddCategory}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-[#1E1B18] text-white text-xs font-semibold hover:bg-[#332E2A] cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>

                  {/* Dish Editor Form */}
                  {editingItem && (
                    <div className="p-4 rounded-xl border-2 border-[#1E1B18] bg-white space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-base font-bold text-[#1E1B18]">
                          {isNewItem ? 'Add New Dish' : `Edit: ${editingItem.name}`}
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingItem(null);
                            setIsNewItem(false);
                          }}
                          className="text-xs font-semibold text-[#6B6259] hover:text-[#1E1B18] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-[#47403A] mb-1">
                            Dish Name *
                          </label>
                          <input
                            type="text"
                            value={editingItem.name}
                            onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                            placeholder="e.g. Chicken Angara Tikka"
                            className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#47403A] mb-1">
                            Category
                          </label>
                          <select
                            value={editingItem.category}
                            onChange={(e) =>
                              setEditingItem({ ...editingItem, category: e.target.value })
                            }
                            className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9] bg-white"
                          >
                            {draft.categories.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#47403A] mb-1">
                            Full Price (₹) *
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={editingItem.price}
                            onChange={(e) =>
                              setEditingItem({ ...editingItem, price: Number(e.target.value) })
                            }
                            className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9] tabular-nums"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#47403A] mb-1">
                            Half Price (₹, optional)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={editingItem.halfPrice || ''}
                            onChange={(e) =>
                              setEditingItem({
                                ...editingItem,
                                halfPrice: e.target.value ? Number(e.target.value) : undefined,
                              })
                            }
                            placeholder="Leave empty if single size"
                            className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9] tabular-nums"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#47403A] mb-1">
                            Portion Label
                          </label>
                          <input
                            type="text"
                            value={editingItem.portionLabel || ''}
                            onChange={(e) =>
                              setEditingItem({ ...editingItem, portionLabel: e.target.value })
                            }
                            placeholder="e.g. Half / Full or 6 Pcs"
                            className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#47403A] mb-1">
                            Spice Level
                          </label>
                          <select
                            value={editingItem.spiceLevel}
                            onChange={(e) =>
                              setEditingItem({
                                ...editingItem,
                                spiceLevel: e.target.value as MenuItem['spiceLevel'],
                              })
                            }
                            className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9] bg-white"
                          >
                            <option value="Mild">Mild</option>
                            <option value="Medium">Medium</option>
                            <option value="Spicy">Spicy</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#47403A] mb-1">
                          Description
                        </label>
                        <textarea
                          rows={2}
                          value={editingItem.description}
                          onChange={(e) =>
                            setEditingItem({ ...editingItem, description: e.target.value })
                          }
                          placeholder="Short appetizing dish description..."
                          className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9]"
                        />
                      </div>

                      {/* Real Photo Upload + Preset + URL */}
                      <div className="space-y-2.5 p-3 rounded-xl bg-[#FAF9F7] border border-[#E6E2DD]">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <label className="block text-xs font-semibold text-[#1E1B18]">
                            Dish Photo (Upload real photo or pick preset)
                          </label>
                          <label className="inline-flex items-center justify-center gap-1.5 bg-[#C4122F] hover:bg-[#A50E27] text-white text-xs font-semibold px-3 py-2 rounded-lg cursor-pointer whitespace-nowrap">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{uploadingImage ? 'Loading...' : 'Upload Dish Photo'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) =>
                                void handleImageFileChange(e.target.files?.[0], (url) =>
                                  setEditingItem((curr) => (curr ? { ...curr, image: url } : curr))
                                )
                              }
                            />
                          </label>
                        </div>

                        <div className="flex items-center gap-3">
                          <DishImage
                            src={editingItem.image}
                            alt={editingItem.name || 'Dish Preview'}
                            className="w-16 h-16 rounded-lg object-cover border border-[#D8D1C9] shrink-0"
                          />
                          <div className="flex-1 min-w-0 space-y-2">
                            <div className="flex flex-wrap gap-1.5">
                              {PHOTO_PRESETS.map((p) => (
                                <button
                                  key={p.label}
                                  type="button"
                                  onClick={() => setEditingItem({ ...editingItem, image: p.url })}
                                  className={`px-2 py-1 rounded-lg text-[11px] border cursor-pointer ${
                                    editingItem.image === p.url
                                      ? 'bg-[#1E1B18] text-white border-[#1E1B18]'
                                      : 'bg-white text-[#47403A] border-[#D8D1C9]'
                                  }`}
                                >
                                  {p.label}
                                </button>
                              ))}
                            </div>
                            <input
                              type="text"
                              value={
                                editingItem.image.startsWith('data:')
                                  ? 'Uploaded custom photo'
                                  : editingItem.image
                              }
                              onChange={(e) =>
                                setEditingItem({ ...editingItem, image: e.target.value })
                              }
                              placeholder="Or paste custom image URL"
                              className="w-full px-3 py-1.5 text-xs rounded-lg border border-[#D8D1C9] bg-white"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 pt-1">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1E1B18] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editingItem.isAvailable}
                            onChange={(e) =>
                              setEditingItem({ ...editingItem, isAvailable: e.target.checked })
                            }
                            className="w-4 h-4 accent-[#C4122F]"
                          />
                          <span>Available in Stock</span>
                        </label>

                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1E1B18] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editingItem.isBestseller}
                            onChange={(e) =>
                              setEditingItem({ ...editingItem, isBestseller: e.target.checked })
                            }
                            className="w-4 h-4 accent-[#C4122F]"
                          />
                          <span>Mark as Bestseller</span>
                        </label>
                      </div>

                      <button
                        type="button"
                        onClick={handleSaveDish}
                        className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 bg-[#C4122F] hover:bg-[#A50E27] text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        <span>{isNewItem ? 'Save & Publish Dish' : 'Save Dish Changes'}</span>
                      </button>
                    </div>
                  )}

                  {/* Menu Items List */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-bold text-[#1E1B18]">
                        All Menu Items ({draft.menu.length})
                      </h3>
                      <button
                        type="button"
                        onClick={handleOpenNewDish}
                        className="inline-flex items-center gap-1.5 bg-[#C4122F] hover:bg-[#A50E27] text-white text-xs font-semibold px-3.5 py-2.5 rounded-xl transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add New Dish</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5">
                      {draft.menu.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl border border-[#E6E2DD] bg-white"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <DishImage
                              src={item.image}
                              alt={item.name}
                              className="w-14 h-14 rounded-lg object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-sm text-[#1E1B18] truncate">
                                {item.name}
                              </p>
                              <p className="text-xs text-[#6B6259] tabular-nums">
                                {item.category} · ₹{item.price}
                                {item.halfPrice ? ` (Half ₹${item.halfPrice})` : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleToggleDishFlag(item.id, 'isAvailable')}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                                item.isAvailable
                                  ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                                  : 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                              }`}
                            >
                              {item.isAvailable ? 'In Stock' : 'Out of Stock'}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleDishFlag(item.id, 'isBestseller')}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                                item.isBestseller
                                  ? 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]'
                                  : 'bg-[#FAF9F7] text-[#6B6259] border-[#E6E2DD]'
                              }`}
                            >
                              {item.isBestseller ? 'Bestseller' : 'Standard'}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setIsNewItem(false);
                                setEditingItem({ ...item });
                              }}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#1E1B18] text-white hover:bg-[#332E2A] cursor-pointer"
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteDish(item.id)}
                              className="p-2 rounded-lg text-[#8C8177] hover:text-[#C4122F] hover:bg-[#FDF2F4] cursor-pointer"
                              aria-label={`Delete ${item.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: STORE & PHOTO */}
              {activeTab === 'store' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl border border-[#E6E2DD] bg-[#FAF9F7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#1E1B18]">
                        Live Restaurant Status
                      </h3>
                      <p className="text-xs text-[#6B6259]">
                        Instantly show customers whether Arman Chicken Point is open or closed.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const nextOpen = !draft.settings.isOpen;
                        const nextDraft = {
                          ...draft,
                          settings: {
                            ...draft.settings,
                            isOpen: nextOpen,
                            statusBadgeText: nextOpen
                              ? 'Open now · till 11 PM'
                              : 'Closed now · Opens 11 AM',
                          },
                        };
                        setDraft(nextDraft);
                      }}
                      className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        draft.settings.isOpen
                          ? 'bg-[#22C55E] text-white'
                          : 'bg-[#C4122F] text-white'
                      }`}
                    >
                      {draft.settings.isOpen ? 'Status: OPEN NOW' : 'Status: CLOSED'}
                    </button>
                  </div>

                  {/* Upload Real Restaurant Hero Photo */}
                  <div className="p-4 rounded-xl border border-[#E6E2DD] bg-[#FAF9F7] space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h3 className="font-display text-sm font-bold text-[#1E1B18]">
                          Real Restaurant Storefront Photo
                        </h3>
                        <p className="text-xs text-[#6B6259]">
                          Upload your real Arman Chicken Point storefront photo from phone or gallery.
                        </p>
                      </div>
                      <label className="inline-flex items-center justify-center gap-1.5 bg-[#C4122F] hover:bg-[#A50E27] text-white text-xs font-semibold px-4 py-2.5 rounded-xl cursor-pointer whitespace-nowrap">
                        <Upload className="w-4 h-4" />
                        <span>{uploadingImage ? 'Loading...' : 'Upload Real Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            void handleImageFileChange(e.target.files?.[0], (url) =>
                              setDraft((curr) =>
                                curr
                                  ? { ...curr, settings: { ...curr.settings, heroImage: url } }
                                  : curr
                              )
                            )
                          }
                        />
                      </label>
                    </div>

                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                      <DishImage
                        src={draft.settings.heroImage}
                        alt="Storefront preview"
                        className="w-full sm:w-32 h-28 sm:h-24 rounded-xl object-cover border border-[#D8D1C9]"
                      />
                      <div className="w-full flex-1 space-y-2">
                        <input
                          type="text"
                          value={
                            draft.settings.heroImage.startsWith('data:')
                              ? 'Uploaded real restaurant photo'
                              : draft.settings.heroImage
                          }
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              settings: { ...draft.settings, heroImage: e.target.value },
                            })
                          }
                          placeholder="Or paste custom photo URL"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-[#D8D1C9] bg-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              settings: {
                                ...draft.settings,
                                heroImage: GENERATED_IMAGES.heroStorefront,
                              },
                            })
                          }
                          className="text-[11px] font-semibold text-[#6B6259] hover:text-[#1E1B18] cursor-pointer"
                        >
                          Reset to default storefront photo
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#47403A] mb-1">
                        Restaurant Brand Name
                      </label>
                      <input
                        type="text"
                        value={draft.settings.name}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            settings: { ...draft.settings, name: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#47403A] mb-1">
                        Status Pill Text
                      </label>
                      <input
                        type="text"
                        value={draft.settings.statusBadgeText}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            settings: { ...draft.settings, statusBadgeText: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#47403A] mb-1">
                        Display Phone Number
                      </label>
                      <input
                        type="text"
                        value={draft.settings.phone}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            settings: { ...draft.settings, phone: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#47403A] mb-1">
                        WhatsApp Number (with 91, digits only)
                      </label>
                      <input
                        type="text"
                        value={draft.settings.whatsappNumber}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            settings: { ...draft.settings, whatsappNumber: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9] font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#47403A] mb-1">
                        Today Hours Summary
                      </label>
                      <input
                        type="text"
                        value={draft.settings.hoursSummary}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            settings: { ...draft.settings, hoursSummary: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#47403A] mb-1">
                        Top Promo Tag (under WhatsApp icon)
                      </label>
                      <div className="flex gap-2 items-center">
                        <input
                          type="text"
                          value={draft.settings.promoTag}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              settings: { ...draft.settings, promoTag: e.target.value },
                            })
                          }
                          className="flex-1 px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9]"
                        />
                        <label className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={draft.settings.showPromoTag}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                settings: { ...draft.settings, showPromoTag: e.target.checked },
                              })
                            }
                            className="w-4 h-4 accent-[#C4122F]"
                          />
                          Show
                        </label>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#47403A] mb-1">
                      Full Restaurant Address
                    </label>
                    <input
                      type="text"
                      value={draft.settings.address}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          settings: { ...draft.settings, address: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#47403A] mb-1">
                      Hero Headline
                    </label>
                    <input
                      type="text"
                      value={draft.settings.heroHeadline}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          settings: { ...draft.settings, heroHeadline: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#47403A] mb-1">
                      Hero Subtitle
                    </label>
                    <textarea
                      rows={2}
                      value={draft.settings.heroSubtitle}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          settings: { ...draft.settings, heroSubtitle: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#47403A] mb-1">
                      Brand Story (Footer Paragraph)
                    </label>
                    <textarea
                      rows={3}
                      value={draft.settings.brandStory}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          settings: { ...draft.settings, brandStory: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9]"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void persistDraft(draft, 'Store settings & photo saved')}
                    className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#C4122F] hover:bg-[#A50E27] text-white font-semibold px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{saving ? 'Saving...' : 'Save Store Settings'}</span>
                  </button>
                </div>
              )}

              {/* TAB 3: WEBSITE FEATURES & SECTIONS */}
              {activeTab === 'features' && (
                <div className="space-y-6">
                  {/* Visual Lighting & Top Offer Strip */}
                  <div className="p-4 rounded-xl border border-[#E6E2DD] bg-[#FAF9F7] space-y-4">
                    <h3 className="font-display text-sm font-bold text-[#1E1B18]">
                      Website Lighting, Offer Banner & Sections
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {(
                        [
                          { key: 'warmLighting', label: 'Warm Restaurant Lighting Glow' },
                          { key: 'announcementEnabled', label: 'Top Offer Announcement Strip' },
                          { key: 'showMenuSection', label: 'Show Menu Section' },
                          { key: 'enableWhatsappOrdering', label: 'Enable WhatsApp Ordering & Bag' },
                          { key: 'showFeaturesSection', label: 'Show Restaurant Highlights' },
                          { key: 'showLocationSection', label: 'Show Live Location Map' },
                          { key: 'showGallerySection', label: 'Show Inside Gallery' },
                          { key: 'showReviewsSection', label: 'Show Customer Reviews' },
                          { key: 'showStickyBar', label: 'Show Bottom Sticky Action Bar' },
                        ] as const
                      ).map(({ key, label }) => (
                        <label
                          key={key}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-white border border-[#E6E2DD] cursor-pointer"
                        >
                          <span className="text-xs font-semibold text-[#1E1B18]">{label}</span>
                          <input
                            type="checkbox"
                            checked={Boolean(draft.settings[key])}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                settings: { ...draft.settings, [key]: e.target.checked },
                              })
                            }
                            className="w-4 h-4 accent-[#C4122F]"
                          />
                        </label>
                      ))}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#47403A] mb-1">
                        Top Offer Announcement Text
                      </label>
                      <input
                        type="text"
                        value={draft.settings.announcementText}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            settings: { ...draft.settings, announcementText: e.target.value },
                          })
                        }
                        placeholder="e.g. Today Special: Free Cold Drink on Family Combo!"
                        className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9] bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#47403A] mb-1">
                        Delivery & Service Note
                      </label>
                      <input
                        type="text"
                        value={draft.settings.deliveryNote}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            settings: { ...draft.settings, deliveryNote: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9] bg-white"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void persistDraft(draft, 'Website features & toggles saved')}
                      className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#C4122F] hover:bg-[#A50E27] text-white text-sm font-semibold px-5 py-2.5 rounded-xl cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      <span>{saving ? 'Saving...' : 'Save Feature Settings'}</span>
                    </button>
                  </div>

                  {/* Custom Feature Cards Manager */}
                  <div className="p-4 rounded-xl border border-[#E6E2DD] bg-white space-y-4">
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#1E1B18]">
                        Add Custom Website Features / Services ({draft.features.length})
                      </h3>
                      <p className="text-xs text-[#6B6259]">
                        Add new features like Home Delivery, Party Catering, Family Hall, or Halal Guarantee.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        value={newFeatTitle}
                        onChange={(e) => setNewFeatTitle(e.target.value)}
                        placeholder="Feature Title (e.g. Free Home Delivery)"
                        className="px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9]"
                      />
                      <input
                        type="text"
                        value={newFeatDesc}
                        onChange={(e) => setNewFeatDesc(e.target.value)}
                        placeholder="Short description..."
                        className="px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9]"
                      />
                      <div className="flex gap-2">
                        <select
                          value={newFeatIcon}
                          onChange={(e) =>
                            setNewFeatIcon(e.target.value as FeatureHighlight['icon'])
                          }
                          className="flex-1 px-2.5 py-2 text-sm rounded-lg border border-[#D8D1C9] bg-white"
                        >
                          <option value="flame">Flame</option>
                          <option value="shield">Shield</option>
                          <option value="clock">Fast Clock</option>
                          <option value="truck">Delivery</option>
                          <option value="utensils">Dining</option>
                          <option value="sparkles">Special</option>
                        </select>
                        <button
                          type="button"
                          onClick={handleAddFeature}
                          className="px-3.5 py-2 rounded-lg bg-[#1E1B18] text-white text-xs font-semibold hover:bg-[#332E2A] cursor-pointer whitespace-nowrap"
                        >
                          Add
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {draft.features.map((feat) => (
                        <div
                          key={feat.id}
                          className="flex items-start justify-between gap-2 p-3 rounded-xl border border-[#E6E2DD] bg-[#FAF9F7]"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-xs text-[#1E1B18]">{feat.title}</p>
                            <p className="text-[11px] text-[#5C534B] mt-0.5">{feat.description}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteFeature(feat.id)}
                            className="p-1.5 text-[#8C8177] hover:text-[#C4122F] cursor-pointer shrink-0"
                            aria-label={`Remove feature ${feat.title}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Customer Reviews Manager */}
                  <div className="p-4 rounded-xl border border-[#E6E2DD] bg-white space-y-4">
                    <h3 className="font-display text-sm font-bold text-[#1E1B18]">
                      Customer Reviews ({draft.reviews.length})
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        value={newRevAuthor}
                        onChange={(e) => setNewRevAuthor(e.target.value)}
                        placeholder="Customer Name"
                        className="px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9]"
                      />
                      <input
                        type="text"
                        value={newRevComment}
                        onChange={(e) => setNewRevComment(e.target.value)}
                        placeholder="Review comment..."
                        className="px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9]"
                      />
                      <div className="flex gap-2">
                        <select
                          value={newRevRating}
                          onChange={(e) => setNewRevRating(Number(e.target.value))}
                          className="flex-1 px-2.5 py-2 text-sm rounded-lg border border-[#D8D1C9] bg-white"
                        >
                          <option value={5}>5 Stars</option>
                          <option value={4}>4 Stars</option>
                        </select>
                        <button
                          type="button"
                          onClick={handleAddReview}
                          className="px-3.5 py-2 rounded-lg bg-[#1E1B18] text-white text-xs font-semibold hover:bg-[#332E2A] cursor-pointer whitespace-nowrap"
                        >
                          Add
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {draft.reviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="flex items-start justify-between gap-2 p-3 rounded-xl border border-[#E6E2DD] bg-[#FAF9F7]"
                        >
                          <div>
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1E1B18]">
                              <span>{rev.author}</span>
                              <span className="inline-flex items-center gap-0.5 text-[#D97706]">
                                <Star className="w-3 h-3 fill-[#D97706]" />
                                {rev.rating}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#5C534B] mt-0.5">{rev.comment}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(rev.id)}
                            className="p-1.5 text-[#8C8177] hover:text-[#C4122F] cursor-pointer shrink-0"
                            aria-label={`Remove review by ${rev.author}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: FESTIVAL & WEBSITE THEMES */}
              {activeTab === 'themes' &&
                (() => {
                  const selectedTheme = getWebsiteThemeById(draft.settings.themeId);
                  const animationsOn = draft.settings.themeAnimationEnabled !== false;
                  const filteredThemes =
                    themeCategoryFilter === 'All'
                      ? WEBSITE_THEMES
                      : WEBSITE_THEMES.filter((t) => t.category === themeCategoryFilter);

                  return (
                    <div className="space-y-5">
                      {/* Active Theme Live Preview & Publish Bar */}
                      <div className="rounded-2xl border border-[#E6E2DD] bg-[#FAF9F7] overflow-hidden">
                        <div
                          style={{ backgroundColor: selectedTheme.headerBg }}
                          className="px-4 py-3 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-display text-sm sm:text-base font-bold tracking-tight">
                                {selectedTheme.name}
                              </span>
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white/20 text-white">
                                {selectedTheme.category}
                              </span>
                            </div>
                            <p className="text-[11px] text-white/90 mt-0.5 truncate">
                              {selectedTheme.greetingText ||
                                'Classic crimson storefront with clean signature styling'}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                              void persistDraft(
                                draft,
                                `${selectedTheme.name} theme published live for all visitors`
                              )
                            }
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#1E1B18] hover:bg-white/90 text-xs font-bold shadow-sm cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>{saving ? 'Publishing...' : 'Publish Theme Live'}</span>
                          </button>
                        </div>

                        <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
                          <label className="flex items-center gap-2.5 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={animationsOn}
                              onChange={(e) =>
                                setDraft({
                                  ...draft,
                                  settings: {
                                    ...draft.settings,
                                    themeAnimationEnabled: e.target.checked,
                                  },
                                })
                              }
                              className="w-4 h-4 rounded accent-[#C4122F]"
                            />
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E1B18]">
                              <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
                              <span>
                                Enable Festival Animations (Diya, Crescent, Fanoos, Kites & Sparkles)
                              </span>
                            </span>
                          </label>
                          <span className="text-[11px] text-[#6B6259]">
                            {WEBSITE_THEMES.length} themes ready · Hindu, Muslim & Celebration
                          </span>
                        </div>
                      </div>

                      {/* Category Filter Pills */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {(
                          [
                            { id: 'All', label: `All Themes (${WEBSITE_THEMES.length})` },
                            {
                              id: 'Hindu Festival',
                              label: `Hindu Festivals (${WEBSITE_THEMES.filter((t) => t.category === 'Hindu Festival').length})`,
                            },
                            {
                              id: 'Muslim Festival',
                              label: `Muslim Festivals (${WEBSITE_THEMES.filter((t) => t.category === 'Muslim Festival').length})`,
                            },
                            { id: 'Classic', label: 'Classic' },
                            { id: 'Celebration', label: 'Celebration' },
                          ] as const
                        ).map((cat) => (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setThemeCategoryFilter(cat.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                              themeCategoryFilter === cat.id
                                ? 'bg-[#1E1B18] text-white border-[#1E1B18]'
                                : 'bg-white text-[#47403A] border-[#D8D1C9] hover:border-[#1E1B18]'
                            }`}
                          >
                            {cat.label}
                          </button>
                        ))}
                      </div>

                      {/* 13 Themes Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {filteredThemes.map((theme) => {
                          const isSelected = selectedTheme.id === theme.id;
                          return (
                            <button
                              key={theme.id}
                              type="button"
                              onClick={() =>
                                setDraft({
                                  ...draft,
                                  settings: {
                                    ...draft.settings,
                                    themeId: theme.id,
                                  },
                                })
                              }
                              className={`text-left rounded-xl border transition-all overflow-hidden cursor-pointer flex flex-col ${
                                isSelected
                                  ? 'border-[#1E1B18] ring-2 ring-[#1E1B18]/15 bg-[#FAF9F7]'
                                  : 'border-[#E6E2DD] bg-white hover:border-[#8C8177]'
                              }`}
                            >
                              {/* Color Header Strip */}
                              <div
                                style={{ backgroundColor: theme.headerBg }}
                                className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-white"
                              >
                                <span className="font-display text-xs font-bold tracking-wide truncate">
                                  ARMAN CHICKEN POINT
                                </span>
                                <span
                                  style={{ backgroundColor: theme.accentColor }}
                                  className="w-4 h-4 rounded-full border border-white/60 shrink-0"
                                />
                              </div>

                              {/* Greeting Preview */}
                              <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                                <div>
                                  <div className="flex items-start justify-between gap-2">
                                    <p className="font-display text-sm font-bold text-[#1E1B18] leading-snug">
                                      {theme.name}
                                    </p>
                                    {isSelected && (
                                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#1E1B18] text-white shrink-0">
                                        <Check className="w-3 h-3" />
                                        Selected
                                      </span>
                                    )}
                                  </div>

                                  <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                                    <span
                                      style={{
                                        backgroundColor: theme.bannerBg,
                                        color: theme.bannerText,
                                        borderColor: theme.bannerBorder,
                                      }}
                                      className="text-[10px] font-semibold px-2 py-0.5 rounded-md border"
                                    >
                                      {theme.category}
                                    </span>
                                    {theme.motif !== 'none' && (
                                      <span className="text-[10px] text-[#6B6259] font-medium">
                                        Animated Motif
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <p className="text-[11px] text-[#5C534B] line-clamp-2 leading-relaxed">
                                  {theme.greetingText ||
                                    'Original Arman Crimson branding with no festival ribbon.'}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[#E6E2DD]">
                        <p className="text-xs text-[#6B6259]">
                          Selected: <strong className="text-[#1E1B18]">{selectedTheme.name}</strong> ·
                          Animations {animationsOn ? 'ON' : 'OFF'}
                        </p>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() =>
                            void persistDraft(
                              draft,
                              `${selectedTheme.name} theme published live for all visitors`
                            )
                          }
                          className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#C4122F] hover:bg-[#A50E27] text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
                        >
                          <Save className="w-4 h-4" />
                          <span>{saving ? 'Publishing...' : 'Save & Publish Theme Live'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })()}

              {/* TAB 4: LIVE LOCATION */}
              {activeTab === 'location' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl border border-[#E6E2DD] bg-[#FAF9F7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#1E1B18]">
                        Restaurant Live Map Pin
                      </h3>
                      <p className="text-xs text-[#6B6259]">
                        Stand at Arman Chicken Point and tap to capture exact GPS coordinates, or enter manually.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleDetectStoreCoords}
                      className="inline-flex items-center justify-center gap-1.5 bg-[#1E1B18] hover:bg-[#332E2A] text-white text-xs font-semibold px-3.5 py-2.5 rounded-xl cursor-pointer whitespace-nowrap"
                    >
                      <LocateFixed className="w-4 h-4" />
                      <span>Use My Current GPS</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#47403A] mb-1">
                        Latitude
                      </label>
                      <input
                        type="number"
                        step="0.000001"
                        value={draft.settings.latitude}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            settings: { ...draft.settings, latitude: Number(e.target.value) },
                          })
                        }
                        className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9] font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#47403A] mb-1">
                        Longitude
                      </label>
                      <input
                        type="number"
                        step="0.000001"
                        value={draft.settings.longitude}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            settings: { ...draft.settings, longitude: Number(e.target.value) },
                          })
                        }
                        className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9] font-mono tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#47403A] mb-1">
                      Google Maps Share Link
                    </label>
                    <input
                      type="url"
                      value={draft.settings.mapsShareUrl}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          settings: { ...draft.settings, mapsShareUrl: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#47403A] mb-1">
                      Direction Step 1
                    </label>
                    <input
                      type="text"
                      value={draft.settings.landmarkStep1}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          settings: { ...draft.settings, landmarkStep1: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#47403A] mb-1">
                      Direction Step 2
                    </label>
                    <input
                      type="text"
                      value={draft.settings.landmarkStep2}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          settings: { ...draft.settings, landmarkStep2: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9]"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void persistDraft(draft, 'Live location settings saved')}
                    className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#C4122F] hover:bg-[#A50E27] text-white font-semibold px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{saving ? 'Saving...' : 'Save Location Settings'}</span>
                  </button>
                </div>
              )}

              {/* TAB 5: GALLERY */}
              {activeTab === 'gallery' && (
                <div className="space-y-5">
                  <div className="p-4 rounded-xl border border-[#E6E2DD] bg-[#FAF9F7] space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-[#1E1B18]">
                        Add "Inside the Restaurant" Photo
                      </h3>
                      <label className="inline-flex items-center justify-center gap-1.5 bg-[#1E1B18] hover:bg-[#332E2A] text-white text-xs font-semibold px-3.5 py-2 rounded-lg cursor-pointer whitespace-nowrap">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingImage ? 'Loading...' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            void handleImageFileChange(e.target.files?.[0], (url) =>
                              setNewGalImage(url)
                            )
                          }
                        />
                      </label>
                    </div>

                    <div className="flex items-center gap-3">
                      <DishImage
                        src={newGalImage}
                        alt="New gallery preview"
                        className="w-16 h-16 rounded-lg object-cover border border-[#D8D1C9] shrink-0"
                      />
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          value={newGalCaption}
                          onChange={(e) => setNewGalCaption(e.target.value)}
                          placeholder="Caption (e.g. Family Seating)"
                          className="px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9] bg-white"
                        />
                        <input
                          type="text"
                          value={newGalImage.startsWith('data:') ? 'Uploaded photo' : newGalImage}
                          onChange={(e) => setNewGalImage(e.target.value)}
                          placeholder="Or paste Image URL"
                          className="px-3 py-2 text-base sm:text-sm rounded-lg border border-[#D8D1C9] bg-white"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {PHOTO_PRESETS.map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => setNewGalImage(p.url)}
                          className={`px-2.5 py-1 rounded-lg text-xs border cursor-pointer ${
                            newGalImage === p.url
                              ? 'bg-[#1E1B18] text-white border-[#1E1B18]'
                              : 'bg-white text-[#47403A] border-[#D8D1C9]'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleAddGallery}
                      className="inline-flex items-center gap-1.5 bg-[#C4122F] hover:bg-[#A50E27] text-white text-xs font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add to Restaurant Gallery</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {draft.gallery.map((gal) => (
                      <div
                        key={gal.id}
                        className="flex items-center gap-3 p-3 rounded-xl border border-[#E6E2DD] bg-white"
                      >
                        <label className="relative cursor-pointer group shrink-0">
                          <DishImage
                            src={gal.image}
                            alt={gal.caption}
                            className="w-16 h-16 rounded-lg object-cover border border-[#E6E2DD]"
                          />
                          <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 rounded-lg flex items-center justify-center text-white text-[10px] font-semibold transition-opacity">
                            Change
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              void handleImageFileChange(e.target.files?.[0], (url) => {
                                setDraft((curr) =>
                                  curr
                                    ? {
                                        ...curr,
                                        gallery: curr.gallery.map((g) =>
                                          g.id === gal.id ? { ...g, image: url } : g
                                        ),
                                      }
                                    : curr
                                );
                              })
                            }
                          />
                        </label>
                        <div className="flex-1 min-w-0 space-y-1">
                          <input
                            type="text"
                            value={gal.caption}
                            onChange={(e) => {
                              const nextGal = draft.gallery.map((g) =>
                                g.id === gal.id ? { ...g, caption: e.target.value } : g
                              );
                              setDraft({ ...draft, gallery: nextGal });
                            }}
                            className="w-full px-2.5 py-1.5 text-sm font-medium rounded-lg border border-[#D8D1C9]"
                          />
                          <p className="text-[10px] text-[#6B6259]">Tap photo to replace</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteGallery(gal.id)}
                          className="p-2 text-[#8C8177] hover:text-[#C4122F] cursor-pointer"
                          aria-label={`Remove ${gal.caption}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void persistDraft(draft, 'Gallery photos & captions saved')}
                    className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#1E1B18] hover:bg-[#332E2A] text-white text-sm font-semibold px-5 py-2.5 rounded-xl cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Gallery Edits</span>
                  </button>
                </div>
              )}

              {/* TAB 6: PASSWORD & INBOX */}
              {activeTab === 'inquiries' && (
                <div className="space-y-6">
                  {/* Change Admin Password / PIN */}
                  <div className="p-4 rounded-xl border border-[#E6E2DD] bg-[#FAF9F7] space-y-3">
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#1E1B18]">
                        Change Admin Password / PIN
                      </h3>
                      <p className="text-xs text-[#6B6259] mt-0.5">
                        Minimum 4 characters (numbers or letters). Takes effect immediately.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="relative">
                        <input
                          type={showNewPin ? 'text' : 'password'}
                          value={newPinValue}
                          onChange={(e) => setNewPinValue(e.target.value)}
                          placeholder="New Password / PIN"
                          className="w-full pl-3 pr-10 py-2.5 text-base sm:text-sm rounded-lg border border-[#D8D1C9] bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPin((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6B6259] cursor-pointer"
                          aria-label={showNewPin ? 'Hide password' : 'Show password'}
                        >
                          {showNewPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <input
                        type={showNewPin ? 'text' : 'password'}
                        value={confirmPinValue}
                        onChange={(e) => setConfirmPinValue(e.target.value)}
                        placeholder="Confirm New Password / PIN"
                        className="w-full px-3 py-2.5 text-base sm:text-sm rounded-lg border border-[#D8D1C9] bg-white"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleUpdatePin()}
                      className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1E1B18] text-white text-xs font-semibold hover:bg-[#332E2A] cursor-pointer whitespace-nowrap"
                    >
                      {saving ? 'Updating...' : 'Update Password / PIN'}
                    </button>
                  </div>

                  {/* Customer Inquiries */}
                  <div className="space-y-3">
                    <h3 className="font-display text-base font-bold text-[#1E1B18] flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-[#C4122F]" />
                      <span>Customer Inquiries & Catering Requests ({draft.inquiries.length})</span>
                    </h3>
                    {draft.inquiries.length === 0 ? (
                      <p className="text-xs text-[#6B6259] bg-[#FAF9F7] border border-[#E6E2DD] rounded-xl p-4">
                        No customer inquiries yet. Messages submitted from the footer form appear here.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {draft.inquiries.map((inq) => (
                          <div
                            key={inq.id}
                            className="p-3.5 rounded-xl border border-[#E6E2DD] bg-[#FAF9F7] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div>
                              <p className="font-semibold text-sm text-[#1E1B18]">
                                {inq.name} {inq.phone ? `· ${inq.phone}` : ''}
                              </p>
                              <p className="text-xs text-[#47403A] mt-1">{inq.message}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={async () => {
                                  const nextStatus: 'New' | 'Resolved' =
                                    inq.status === 'New' ? 'Resolved' : 'New';
                                  const nextDraft = {
                                    ...draft,
                                    inquiries: draft.inquiries.map((i) =>
                                      i.id === inq.id ? { ...i, status: nextStatus } : i
                                    ),
                                  };
                                  setDraft(nextDraft);
                                  if (isCloudAdmin) {
                                    try {
                                      await updateInquiryStatusInFirestore(inq.id, nextStatus);
                                      setSaveBanner('Inquiry status updated live');
                                    } catch {
                                      setErrorBanner('Could not update inquiry status in cloud.');
                                    }
                                  }
                                }}
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                                  inq.status === 'New'
                                    ? 'bg-[#C4122F] text-white'
                                    : 'bg-[#ECFDF5] text-[#065F46]'
                                }`}
                              >
                                {inq.status}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Reset Defaults */}
                  <div className="p-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#991B1B]">
                        Reset Website to Default
                      </h3>
                      <p className="text-xs text-[#7F1D1D]">
                        Restore original Arman Chicken Point menu, gallery, and store details.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleResetAll()}
                      className="inline-flex items-center justify-center gap-1.5 bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-semibold px-3.5 py-2.5 rounded-xl cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset All Data</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
