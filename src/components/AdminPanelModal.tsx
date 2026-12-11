import React, { useEffect, useState } from 'react';
import {
  Check,
  Image as ImageIcon,
  KeyRound,
  LocateFixed,
  LogOut,
  MapPin,
  MessageSquare,
  Plus,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Store,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import {
  GENERATED_IMAGES,
  type GalleryItem,
  type MenuItem,
  type RestaurantData,
} from '../data/defaultRestaurantData';
import { DishImage } from './DishImage';

interface AdminPanelModalProps {
  open: boolean;
  onClose: () => void;
  publicData: Omit<RestaurantData, 'inquiries'> & { inquiries?: RestaurantData['inquiries'] };
  onDataSaved: (updated: RestaurantData) => void;
  onResetDefaults: (pin: string) => Promise<RestaurantData | null>;
}

type AdminTab = 'menu' | 'store' | 'location' | 'gallery' | 'inquiries';

const PHOTO_PRESETS = [
  { label: 'Storefront', url: GENERATED_IMAGES.heroStorefront },
  { label: 'Tandoori & Grill', url: GENERATED_IMAGES.tandooriGrill },
  { label: 'Crispy Fried', url: GENERATED_IMAGES.crispyFried },
  { label: 'Chicken Biryani', url: GENERATED_IMAGES.chickenBiryani },
  { label: 'Dining & Counter', url: GENERATED_IMAGES.diningCounter },
  { label: 'Butter Chicken & Naan', url: GENERATED_IMAGES.butterChicken },
];

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  open,
  onClose,
  publicData,
  onDataSaved,
  onResetDefaults,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [activePin, setActivePin] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const [draft, setDraft] = useState<RestaurantData | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('menu');
  const [saving, setSaving] = useState(false);
  const [saveBanner, setSaveBanner] = useState<string | null>(null);

  // New category input
  const [newCategory, setNewCategory] = useState('');

  // Editing / creating menu item state
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isNewItem, setIsNewItem] = useState(false);

  // New gallery item
  const [newGalCaption, setNewGalCaption] = useState('');
  const [newGalImage, setNewGalImage] = useState(GENERATED_IMAGES.tandooriGrill);

  // New PIN input
  const [newPinValue, setNewPinValue] = useState('');

  useEffect(() => {
    if (!open) {
      setAuthError(null);
      setSaveBanner(null);
    }
  }, [open]);

  if (!open) return null;

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifying(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pinInput.trim() }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Static host fallback');
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setAuthError(json.error || 'Incorrect Admin PIN');
        setVerifying(false);
        return;
      }
      setActivePin(pinInput.trim());
      setDraft(structuredClone(json.data as RestaurantData));
      setNewPinValue((json.data as RestaurantData).settings.adminPin || '7891');
      setPinInput('');
    } catch {
      // Local fallback check if API is unreachable (e.g. Cloudflare Pages static hosting)
      const fallbackPin = publicData.settings.adminPin || '7891';
      if (pinInput.trim() === fallbackPin) {
        setActivePin(pinInput.trim());
        setDraft({
          settings: { ...publicData.settings, adminPin: fallbackPin },
          categories: [...publicData.categories],
          menu: [...publicData.menu],
          gallery: [...publicData.gallery],
          inquiries: publicData.inquiries || [],
        });
        setNewPinValue(fallbackPin);
        setPinInput('');
      } else {
        setAuthError('Incorrect Admin PIN');
      }
    } finally {
      setVerifying(false);
    }
  };

  const persistDraft = async (nextDraft: RestaurantData, message = 'Changes saved live') => {
    if (!activePin) return;
    setSaving(true);
    setSaveBanner(null);
    try {
      const res = await fetch('/api/admin/data', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': activePin,
        },
        body: JSON.stringify(nextDraft),
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const json = await res.json();
        const saved = json.data as RestaurantData;
        setDraft(structuredClone(saved));
        setActivePin(saved.settings.adminPin);
        onDataSaved(saved);
        setSaveBanner(message);
      } else {
        // Static host fallback (Cloudflare Pages / localStorage)
        setActivePin(nextDraft.settings.adminPin);
        onDataSaved(nextDraft);
        setSaveBanner(message);
      }
    } catch {
      setActivePin(nextDraft.settings.adminPin);
      onDataSaved(nextDraft);
      setSaveBanner(message);
    } finally {
      setSaving(false);
    }
  };

  const handleOpenNewDish = () => {
    if (!draft) return;
    setIsNewItem(true);
    setEditingItem({
      id: `item-${Date.now()}`,
      name: '',
      category: draft.categories[0] || 'Tandoori & Grill',
      price: 200,
      halfPrice: undefined,
      portionLabel: 'Full Plate',
      description: '',
      image: GENERATED_IMAGES.tandooriGrill,
      spiceLevel: 'Medium',
      isBestseller: false,
      isAvailable: true,
    });
  };

  const handleSaveDish = () => {
    if (!draft || !editingItem || !editingItem.name.trim()) return;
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
    navigator.geolocation.getCurrentPosition((pos) => {
      const nextDraft = {
        ...draft,
        settings: {
          ...draft.settings,
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        },
      };
      setDraft(nextDraft);
      setSaveBanner('Detected device GPS coordinates — click Save Changes to publish.');
    });
  };

  const handleAddGallery = () => {
    if (!draft || !newGalCaption.trim()) return;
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

  const handleUpdatePin = () => {
    if (!draft || newPinValue.trim().length < 4) return;
    const nextDraft = {
      ...draft,
      settings: {
        ...draft.settings,
        adminPin: newPinValue.trim(),
      },
    };
    setDraft(nextDraft);
    void persistDraft(nextDraft, 'Admin PIN updated');
  };

  const handleResetAll = async () => {
    if (!activePin) return;
    const resetData = await onResetDefaults(activePin);
    if (resetData) {
      setDraft(structuredClone(resetData));
      setSaveBanner('Restored default restaurant settings and menu');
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
                Menu, status, live location & gallery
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
                  Enter your Admin PIN to edit menu prices, live status, location, and photos.
                </p>
              </div>

              <div>
                <label htmlFor="admin-pin-input" className="block text-xs font-semibold text-[#47403A] mb-1">
                  Admin PIN
                </label>
                <input
                  id="admin-pin-input"
                  type="password"
                  inputMode="numeric"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Enter 4-digit PIN"
                  autoFocus
                  className="w-full px-3.5 py-3 text-base sm:text-sm rounded-xl border border-[#D8D1C9] focus:outline-none focus:border-[#C4122F] tracking-widest"
                />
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
            </form>
          </div>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="border-b border-[#E6E2DD] bg-[#FAF9F7] px-3 sm:px-4 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
              {(
                [
                  { id: 'menu', label: 'Menu & Prices', icon: Utensils },
                  { id: 'store', label: 'Store & Status', icon: Store },
                  { id: 'location', label: 'Live Location', icon: MapPin },
                  { id: 'gallery', label: 'Gallery Photos', icon: ImageIcon },
                  { id: 'inquiries', label: 'Inquiries & PIN', icon: Settings },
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
              <div className="bg-[#ECFDF5] border-b border-[#A7F3D0] text-[#065F46] px-5 py-2 text-xs font-medium flex items-center justify-between shrink-0">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-4 h-4" />
                  {saveBanner}
                </span>
                <button
                  type="button"
                  onClick={() => setSaveBanner(null)}
                  className="text-[#065F46] hover:underline cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Main Admin Scroll Area */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* TAB 1: MENU & PRICES */}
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
                        className="flex-1 px-3 py-2 text-xs rounded-lg border border-[#D8D1C9] bg-white focus:outline-none focus:border-[#1E1B18]"
                      />
                      <button
                        type="button"
                        onClick={handleAddCategory}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-[#1E1B18] text-white text-xs font-semibold hover:bg-[#332E2A] cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Category</span>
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
                            className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D1C9]"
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
                            className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D1C9] bg-white"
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
                            className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D1C9] tabular-nums"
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
                            className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D1C9] tabular-nums"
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
                            className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D1C9]"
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
                            className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D1C9] bg-white"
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
                          className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D1C9]"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="block text-xs font-semibold text-[#47403A]">
                          Photo (Choose preset or paste custom image URL)
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {PHOTO_PRESETS.map((p) => (
                            <button
                              key={p.label}
                              type="button"
                              onClick={() => setEditingItem({ ...editingItem, image: p.url })}
                              className={`px-2.5 py-1 rounded-lg text-xs border cursor-pointer ${
                                editingItem.image === p.url
                                  ? 'bg-[#1E1B18] text-white border-[#1E1B18]'
                                  : 'bg-[#FAF9F7] text-[#47403A] border-[#D8D1C9]'
                              }`}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          value={editingItem.image}
                          onChange={(e) => setEditingItem({ ...editingItem, image: e.target.value })}
                          placeholder="Image path or URL"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-[#D8D1C9]"
                        />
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
                        className="inline-flex items-center gap-1.5 bg-[#C4122F] hover:bg-[#A50E27] text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        <span>{isNewItem ? 'Publish Dish' : 'Update Dish'}</span>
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
                        className="inline-flex items-center gap-1.5 bg-[#C4122F] hover:bg-[#A50E27] text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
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
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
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
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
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
                              className="px-3 py-1 rounded-lg text-xs font-semibold bg-[#1E1B18] text-white hover:bg-[#332E2A] cursor-pointer"
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteDish(item.id)}
                              className="p-1.5 rounded-lg text-[#8C8177] hover:text-[#C4122F] hover:bg-[#FDF2F4] cursor-pointer"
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

              {/* TAB 2: STORE & STATUS */}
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
                      onClick={() =>
                        setDraft({
                          ...draft,
                          settings: {
                            ...draft.settings,
                            isOpen: !draft.settings.isOpen,
                            statusBadgeText: !draft.settings.isOpen
                              ? 'Open now · till 11 PM'
                              : 'Closed now · Opens 11 AM',
                          },
                        })
                      }
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        draft.settings.isOpen
                          ? 'bg-[#22C55E] text-white'
                          : 'bg-[#C4122F] text-white'
                      }`}
                    >
                      {draft.settings.isOpen ? 'Status: OPEN NOW' : 'Status: CLOSED'}
                    </button>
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
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D1C9]"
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
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D1C9]"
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
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D1C9]"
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
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D1C9] font-mono"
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
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D1C9]"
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
                          className="flex-1 px-3 py-2 text-sm rounded-lg border border-[#D8D1C9]"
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
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D1C9]"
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
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D1C9]"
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
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D1C9]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#47403A] mb-1">
                      Hero Storefront Photo URL
                    </label>
                    <input
                      type="text"
                      value={draft.settings.heroImage}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          settings: { ...draft.settings, heroImage: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D1C9]"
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
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D1C9]"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void persistDraft(draft, 'Store settings saved')}
                    className="inline-flex items-center gap-2 bg-[#C4122F] hover:bg-[#A50E27] text-white font-semibold px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{saving ? 'Saving...' : 'Save Store Settings'}</span>
                  </button>
                </div>
              )}

              {/* TAB 3: LIVE LOCATION */}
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
                      className="inline-flex items-center gap-1.5 bg-[#1E1B18] hover:bg-[#332E2A] text-white text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer whitespace-nowrap"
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
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D1C9] font-mono tabular-nums"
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
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D1C9] font-mono tabular-nums"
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
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D1C9]"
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
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D1C9]"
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
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8D1C9]"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void persistDraft(draft, 'Live location settings saved')}
                    className="inline-flex items-center gap-2 bg-[#C4122F] hover:bg-[#A50E27] text-white font-semibold px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{saving ? 'Saving...' : 'Save Location Settings'}</span>
                  </button>
                </div>
              )}

              {/* TAB 4: GALLERY */}
              {activeTab === 'gallery' && (
                <div className="space-y-5">
                  <div className="p-4 rounded-xl border border-[#E6E2DD] bg-[#FAF9F7] space-y-3">
                    <h3 className="font-display text-sm font-bold text-[#1E1B18]">
                      Add "Inside the Restaurant" Photo
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={newGalCaption}
                        onChange={(e) => setNewGalCaption(e.target.value)}
                        placeholder="Caption (e.g. Family Seating)"
                        className="px-3 py-2 text-sm rounded-lg border border-[#D8D1C9] bg-white"
                      />
                      <input
                        type="text"
                        value={newGalImage}
                        onChange={(e) => setNewGalImage(e.target.value)}
                        placeholder="Image URL"
                        className="px-3 py-2 text-sm rounded-lg border border-[#D8D1C9] bg-white"
                      />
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
                      className="inline-flex items-center gap-1.5 bg-[#C4122F] hover:bg-[#A50E27] text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Gallery Photo</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {draft.gallery.map((gal) => (
                      <div
                        key={gal.id}
                        className="flex items-center gap-3 p-3 rounded-xl border border-[#E6E2DD] bg-white"
                      >
                        <DishImage
                          src={gal.image}
                          alt={gal.caption}
                          className="w-16 h-16 rounded-lg object-cover shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <input
                            type="text"
                            value={gal.caption}
                            onChange={(e) => {
                              const nextGal = draft.gallery.map((g) =>
                                g.id === gal.id ? { ...g, caption: e.target.value } : g
                              );
                              setDraft({ ...draft, gallery: nextGal });
                            }}
                            className="w-full px-2.5 py-1 text-sm font-medium rounded-lg border border-[#D8D1C9]"
                          />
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
                    onClick={() => void persistDraft(draft, 'Gallery captions saved')}
                    className="inline-flex items-center gap-2 bg-[#1E1B18] hover:bg-[#332E2A] text-white text-sm font-semibold px-5 py-2.5 rounded-xl cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Gallery Edits</span>
                  </button>
                </div>
              )}

              {/* TAB 5: INQUIRIES & PIN */}
              {activeTab === 'inquiries' && (
                <div className="space-y-6">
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
                                onClick={() => {
                                  const nextDraft = {
                                    ...draft,
                                    inquiries: draft.inquiries.map((i) =>
                                      i.id === inq.id
                                        ? {
                                            ...i,
                                            status: (i.status === 'New'
                                              ? 'Resolved'
                                              : 'New') as 'New' | 'Resolved',
                                          }
                                        : i
                                    ),
                                  };
                                  setDraft(nextDraft);
                                  void persistDraft(nextDraft, 'Inquiry status updated');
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

                  <div className="p-4 rounded-xl border border-[#E6E2DD] bg-[#FAF9F7] space-y-3">
                    <h3 className="font-display text-sm font-bold text-[#1E1B18]">
                      Change Admin PIN
                    </h3>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newPinValue}
                        onChange={(e) => setNewPinValue(e.target.value)}
                        placeholder="Minimum 4 digits"
                        className="flex-1 px-3 py-2 text-sm rounded-lg border border-[#D8D1C9] bg-white font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleUpdatePin}
                        className="px-4 py-2 rounded-lg bg-[#1E1B18] text-white text-xs font-semibold hover:bg-[#332E2A] cursor-pointer whitespace-nowrap"
                      >
                        Update PIN
                      </button>
                    </div>
                  </div>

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
                      className="inline-flex items-center gap-1.5 bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer whitespace-nowrap"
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
