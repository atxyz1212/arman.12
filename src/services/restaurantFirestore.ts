import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  DEFAULT_RESTAURANT_DATA,
  type CustomerInquiry,
  type CustomerReview,
  type FeatureHighlight,
  type GalleryItem,
  type MenuItem,
  type RestaurantData,
  type StoreSettings,
} from '../data/defaultRestaurantData';
import { OperationType, db, handleFirestoreError } from '../firebase';
import { ensureCompactImage } from '../utils/imageUpload';

export const OWNER_EMAIL = 'aadilxyz720@gmail.com';

const MAX_IMAGE_LENGTH = 445_000;

function clampStr(val: unknown, max: number, fallback = ''): string {
  const s = typeof val === 'string' ? val : fallback;
  return s.slice(0, max);
}

function clampRequiredStr(val: unknown, max: number, fallback: string): string {
  const s = typeof val === 'string' && val.trim().length > 0 ? val.trim() : fallback;
  return s.slice(0, max);
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitizeDocId(rawId: string, prefix: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 100);
  return cleaned || `${prefix}-${Date.now()}`;
}

export async function isAuthorizedAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if ((user.email || '').toLowerCase() === OWNER_EMAIL) {
    return true;
  }
  try {
    const adminDoc = await getDoc(doc(db, 'admins', user.uid));
    return adminDoc.exists();
  } catch {
    return false;
  }
}

export interface LiveRestaurantState {
  hasRemoteConfig: boolean;
  settings: Omit<StoreSettings, 'adminPin'>;
  categories: string[];
  menu: MenuItem[] | null;
  gallery: GalleryItem[] | null;
  features: FeatureHighlight[];
  reviews: CustomerReview[];
}

export function subscribePublicRestaurantData(
  onUpdate: (state: Partial<LiveRestaurantState>) => void
): () => void {
  const configPath = 'restaurant/public';
  const menuPath = 'menu_items';
  const galleryPath = 'gallery_items';

  const unsubConfig = onSnapshot(
    doc(db, 'restaurant', 'public'),
    (snap) => {
      if (!snap.exists()) {
        onUpdate({ hasRemoteConfig: false });
        return;
      }
      const d = snap.data() as Record<string, unknown>;
      const def = DEFAULT_RESTAURANT_DATA.settings;
      const publicSettings: Omit<StoreSettings, 'adminPin'> = {
        name: clampRequiredStr(d.name, 100, def.name),
        shortName: clampRequiredStr(d.shortName, 16, def.shortName),
        city: clampRequiredStr(d.city, 60, def.city),
        promoTag: clampStr(d.promoTag, 60, def.promoTag),
        showPromoTag: typeof d.showPromoTag === 'boolean' ? d.showPromoTag : def.showPromoTag,
        announcementEnabled:
          typeof d.announcementEnabled === 'boolean'
            ? d.announcementEnabled
            : def.announcementEnabled,
        announcementText: clampStr(d.announcementText, 300, def.announcementText),
        warmLighting: typeof d.warmLighting === 'boolean' ? d.warmLighting : def.warmLighting,
        showMenuSection:
          typeof d.showMenuSection === 'boolean' ? d.showMenuSection : def.showMenuSection,
        showFeaturesSection:
          typeof d.showFeaturesSection === 'boolean'
            ? d.showFeaturesSection
            : def.showFeaturesSection,
        showLocationSection:
          typeof d.showLocationSection === 'boolean'
            ? d.showLocationSection
            : def.showLocationSection,
        showGallerySection:
          typeof d.showGallerySection === 'boolean'
            ? d.showGallerySection
            : def.showGallerySection,
        showReviewsSection:
          typeof d.showReviewsSection === 'boolean'
            ? d.showReviewsSection
            : def.showReviewsSection,
        showStickyBar: typeof d.showStickyBar === 'boolean' ? d.showStickyBar : def.showStickyBar,
        enableWhatsappOrdering:
          typeof d.enableWhatsappOrdering === 'boolean'
            ? d.enableWhatsappOrdering
            : def.enableWhatsappOrdering,
        deliveryNote: clampStr(d.deliveryNote, 300, def.deliveryNote),
        isOpen: typeof d.isOpen === 'boolean' ? d.isOpen : def.isOpen,
        statusBadgeText: clampStr(d.statusBadgeText, 80, def.statusBadgeText),
        hoursSummary: clampStr(d.hoursSummary, 80, def.hoursSummary),
        heroHeadline: clampRequiredStr(d.heroHeadline, 140, def.heroHeadline),
        heroSubtitle: clampStr(d.heroSubtitle, 600, def.heroSubtitle),
        heroImage: clampRequiredStr(d.heroImage, MAX_IMAGE_LENGTH, def.heroImage),
        address: clampRequiredStr(d.address, 250, def.address),
        phone: clampRequiredStr(d.phone, 40, def.phone),
        whatsappNumber: clampRequiredStr(d.whatsappNumber, 30, def.whatsappNumber),
        mapsShareUrl: clampStr(d.mapsShareUrl, 400, def.mapsShareUrl),
        latitude: clampNum(d.latitude, -90, 90, def.latitude),
        longitude: clampNum(d.longitude, -180, 180, def.longitude),
        landmarkStep1: clampStr(d.landmarkStep1, 160, def.landmarkStep1),
        landmarkStep2: clampStr(d.landmarkStep2, 160, def.landmarkStep2),
        brandStory: clampStr(d.brandStory, 1500, def.brandStory),
        specialtiesText: clampStr(d.specialtiesText, 800, def.specialtiesText),
        hoursDetailsText: clampStr(d.hoursDetailsText, 800, def.hoursDetailsText),
        footerCardTitle: clampStr(d.footerCardTitle, 120, def.footerCardTitle),
        footerCardSubtitle: clampStr(d.footerCardSubtitle, 120, def.footerCardSubtitle),
        themeId: clampRequiredStr(d.themeId, 40, def.themeId),
        themeAnimationEnabled:
          typeof d.themeAnimationEnabled === 'boolean'
            ? d.themeAnimationEnabled
            : def.themeAnimationEnabled,
      };

      onUpdate({
        hasRemoteConfig: true,
        settings: publicSettings,
        categories: Array.isArray(d.categories)
          ? (d.categories as string[]).filter((c) => typeof c === 'string').slice(0, 30)
          : DEFAULT_RESTAURANT_DATA.categories,
        features: Array.isArray(d.features)
          ? (d.features as FeatureHighlight[]).slice(0, 20)
          : DEFAULT_RESTAURANT_DATA.features,
        reviews: Array.isArray(d.reviews)
          ? (d.reviews as CustomerReview[]).slice(0, 30)
          : DEFAULT_RESTAURANT_DATA.reviews,
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, configPath);
    }
  );

  const menuQuery = query(
    collection(db, menuPath),
    where('isPublic', '==', true),
    limit(100)
  );
  const unsubMenu = onSnapshot(
    menuQuery,
    (snapshot) => {
      if (snapshot.empty) {
        onUpdate({ menu: [] });
        return;
      }
      const rows = snapshot.docs.map((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        return {
          sortOrder: typeof d.sortOrder === 'number' ? d.sortOrder : 9999,
          item: {
            id: docSnap.id,
            name: clampRequiredStr(d.name, 120, 'Dish'),
            category: clampRequiredStr(d.category, 60, 'Non-Veg Specials'),
            price: clampNum(d.price, 0, 100000, 0),
            ...(typeof d.halfPrice === 'number' && d.halfPrice > 0
              ? { halfPrice: clampNum(d.halfPrice, 0, 100000, 0) }
              : {}),
            portionLabel: clampStr(d.portionLabel, 60, ''),
            description: clampStr(d.description, 500, ''),
            image: clampStr(d.image, MAX_IMAGE_LENGTH, ''),
            spiceLevel:
              d.spiceLevel === 'Mild' || d.spiceLevel === 'Spicy' ? d.spiceLevel : 'Medium',
            isBestseller: Boolean(d.isBestseller),
            isAvailable: d.isAvailable !== false,
          } satisfies MenuItem,
        };
      });
      rows.sort((a, b) => a.sortOrder - b.sortOrder);
      onUpdate({ menu: rows.map((r) => r.item) });
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, menuPath);
    }
  );

  const galleryQuery = query(
    collection(db, galleryPath),
    where('isPublic', '==', true),
    limit(30)
  );
  const unsubGallery = onSnapshot(
    galleryQuery,
    (snapshot) => {
      if (snapshot.empty) {
        onUpdate({ gallery: [] });
        return;
      }
      const rows = snapshot.docs.map((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        return {
          sortOrder: typeof d.sortOrder === 'number' ? d.sortOrder : 9999,
          item: {
            id: docSnap.id,
            caption: clampRequiredStr(d.caption, 160, 'Restaurant Photo'),
            image: clampStr(d.image, MAX_IMAGE_LENGTH, ''),
          } satisfies GalleryItem,
        };
      });
      rows.sort((a, b) => a.sortOrder - b.sortOrder);
      onUpdate({ gallery: rows.map((r) => r.item) });
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, galleryPath);
    }
  );

  return () => {
    unsubConfig();
    unsubMenu();
    unsubGallery();
  };
}

export async function loadAdminPrivateState(): Promise<{
  adminPin?: string;
  inquiries: CustomerInquiry[];
}> {
  let adminPin: string | undefined;
  try {
    const privSnap = await getDoc(doc(db, 'restaurant_private', 'admin'));
    if (privSnap.exists()) {
      const val = privSnap.data()?.adminPin;
      if (typeof val === 'string' && val.trim().length >= 4) {
        adminPin = val.trim();
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'restaurant_private/admin');
  }

  let inquiries: CustomerInquiry[] = [];
  try {
    const inqQuery = query(collection(db, 'inquiries'), limit(50));
    const inqSnap = await getDocs(inqQuery);
    inquiries = inqSnap.docs
      .map((dSnap) => {
        const d = dSnap.data() as {
          name?: string;
          phone?: string;
          message?: string;
          status?: string;
          createdAt?: Timestamp;
        };
        return {
          id: dSnap.id,
          name: clampStr(d.name, 80, 'Customer'),
          phone: clampStr(d.phone, 24, ''),
          message: clampStr(d.message, 500, ''),
          createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : new Date().toISOString(),
          status: (d.status === 'Resolved' ? 'Resolved' : 'New') as 'New' | 'Resolved',
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'inquiries');
  }

  return { adminPin, inquiries };
}

export async function saveRestaurantToFirestore(
  nextData: RestaurantData,
  uid: string
): Promise<void> {
  const def = DEFAULT_RESTAURANT_DATA.settings;
  const s = nextData.settings;
  const categories = (nextData.categories.length > 0 ? nextData.categories : DEFAULT_RESTAURANT_DATA.categories)
    .map((c) => clampRequiredStr(c, 60, 'Specials'))
    .slice(0, 30);

  const features = (nextData.features || []).slice(0, 20).map((f) => ({
    id: sanitizeDocId(f.id, 'feat'),
    title: clampRequiredStr(f.title, 80, 'Feature'),
    description: clampStr(f.description, 260, ''),
    icon: f.icon,
  }));

  const reviews = (nextData.reviews || []).slice(0, 30).map((r) => ({
    id: sanitizeDocId(r.id, 'rev'),
    author: clampRequiredStr(r.author, 80, 'Guest'),
    rating: clampNum(r.rating, 1, 5, 5),
    comment: clampStr(r.comment, 400, ''),
    dateLabel: clampStr(r.dateLabel, 40, 'Verified Guest'),
  }));

  const publicConfigPayload = {
    name: clampRequiredStr(s.name, 100, def.name),
    shortName: clampRequiredStr(s.shortName, 16, def.shortName),
    city: clampRequiredStr(s.city, 60, def.city),
    promoTag: clampStr(s.promoTag, 60, ''),
    showPromoTag: Boolean(s.showPromoTag),
    announcementEnabled: Boolean(s.announcementEnabled),
    announcementText: clampStr(s.announcementText, 300, ''),
    warmLighting: Boolean(s.warmLighting),
    showMenuSection: Boolean(s.showMenuSection),
    showFeaturesSection: Boolean(s.showFeaturesSection),
    showLocationSection: Boolean(s.showLocationSection),
    showGallerySection: Boolean(s.showGallerySection),
    showReviewsSection: Boolean(s.showReviewsSection),
    showStickyBar: Boolean(s.showStickyBar),
    enableWhatsappOrdering: Boolean(s.enableWhatsappOrdering),
    deliveryNote: clampStr(s.deliveryNote, 300, ''),
    isOpen: Boolean(s.isOpen),
    statusBadgeText: clampStr(s.statusBadgeText, 80, def.statusBadgeText),
    hoursSummary: clampStr(s.hoursSummary, 80, def.hoursSummary),
    heroHeadline: clampRequiredStr(s.heroHeadline, 140, def.heroHeadline),
    heroSubtitle: clampStr(s.heroSubtitle, 600, ''),
    heroImage: clampRequiredStr(s.heroImage, MAX_IMAGE_LENGTH, def.heroImage),
    address: clampRequiredStr(s.address, 250, def.address),
    phone: clampRequiredStr(s.phone, 40, def.phone),
    whatsappNumber: clampRequiredStr(s.whatsappNumber, 30, def.whatsappNumber),
    mapsShareUrl: clampStr(s.mapsShareUrl, 400, ''),
    latitude: clampNum(s.latitude, -90, 90, def.latitude),
    longitude: clampNum(s.longitude, -180, 180, def.longitude),
    landmarkStep1: clampStr(s.landmarkStep1, 160, ''),
    landmarkStep2: clampStr(s.landmarkStep2, 160, ''),
    brandStory: clampStr(s.brandStory, 1500, ''),
    specialtiesText: clampStr(s.specialtiesText, 800, ''),
    hoursDetailsText: clampStr(s.hoursDetailsText, 800, ''),
    footerCardTitle: clampStr(s.footerCardTitle, 120, ''),
    footerCardSubtitle: clampStr(s.footerCardSubtitle, 120, ''),
    themeId: clampRequiredStr(s.themeId, 40, def.themeId),
    themeAnimationEnabled: s.themeAnimationEnabled !== false,
    categories,
    features,
    reviews,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };

  const compactHeroImage = await ensureCompactImage(s.heroImage, def.heroImage);
  const compactedMenuImages = await Promise.all(
    nextData.menu.slice(0, 100).map((item) => ensureCompactImage(item.image, ''))
  );
  const compactedGalleryImages = await Promise.all(
    nextData.gallery.slice(0, 30).map((gal) => ensureCompactImage(gal.image, def.heroImage))
  );

  const publicConfigPayloadWithCompactHero = {
    ...publicConfigPayload,
    heroImage: clampRequiredStr(compactHeroImage, MAX_IMAGE_LENGTH, def.heroImage),
  };

  let existingMenuIds: string[] = [];
  let existingGalleryIds: string[] = [];
  try {
    const [menuSnap, galSnap] = await Promise.all([
      getDocs(query(collection(db, 'menu_items'), where('isPublic', '==', true), limit(100))),
      getDocs(query(collection(db, 'gallery_items'), where('isPublic', '==', true), limit(30))),
    ]);
    existingMenuIds = menuSnap.docs.map((d) => d.id);
    existingGalleryIds = galSnap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'menu_items');
  }

  try {
    const batch = writeBatch(db);

    batch.set(doc(db, 'restaurant', 'public'), publicConfigPayloadWithCompactHero);

    const cleanPin = (s.adminPin || '').trim();
    if (cleanPin.length >= 4) {
      batch.set(doc(db, 'restaurant_private', 'admin'), {
        adminPin: cleanPin.slice(0, 64),
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
    }

    const nextMenuIds = new Set<string>();
    nextData.menu.slice(0, 100).forEach((item, index) => {
      const id = sanitizeDocId(item.id, 'item');
      nextMenuIds.add(id);
      const payload: Record<string, unknown> = {
        name: clampRequiredStr(item.name, 120, 'Dish'),
        category: clampRequiredStr(item.category, 60, categories[0] || 'Non-Veg Specials'),
        price: clampNum(item.price, 0, 100000, 0),
        portionLabel: clampStr(item.portionLabel, 60, ''),
        description: clampStr(item.description, 500, ''),
        image: clampStr(compactedMenuImages[index], MAX_IMAGE_LENGTH, ''),
        spiceLevel:
          item.spiceLevel === 'Mild' || item.spiceLevel === 'Spicy' ? item.spiceLevel : 'Medium',
        isBestseller: Boolean(item.isBestseller),
        isAvailable: Boolean(item.isAvailable),
        sortOrder: index,
        isPublic: true,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      };
      if (typeof item.halfPrice === 'number' && item.halfPrice > 0) {
        payload.halfPrice = clampNum(item.halfPrice, 0, 100000, 0);
      }
      batch.set(doc(db, 'menu_items', id), payload);
    });

    existingMenuIds.forEach((oldId) => {
      if (!nextMenuIds.has(oldId)) {
        batch.delete(doc(db, 'menu_items', oldId));
      }
    });

    const nextGalleryIds = new Set<string>();
    nextData.gallery.slice(0, 30).forEach((gal, index) => {
      const id = sanitizeDocId(gal.id, 'gal');
      nextGalleryIds.add(id);
      batch.set(doc(db, 'gallery_items', id), {
        caption: clampRequiredStr(gal.caption, 160, 'Restaurant Photo'),
        image: clampRequiredStr(compactedGalleryImages[index], MAX_IMAGE_LENGTH, def.heroImage),
        sortOrder: index,
        isPublic: true,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
    });

    existingGalleryIds.forEach((oldId) => {
      if (!nextGalleryIds.has(oldId)) {
        batch.delete(doc(db, 'gallery_items', oldId));
      }
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'restaurant/public');
  }
}

export async function submitPublicInquiry(
  name: string,
  phone: string,
  message: string
): Promise<void> {
  const cleanName = clampRequiredStr(name, 80, '');
  const cleanMessage = clampRequiredStr(message, 500, '');
  if (!cleanName || !cleanMessage) {
    throw new Error('Name and message are required.');
  }
  try {
    await addDoc(collection(db, 'inquiries'), {
      name: cleanName,
      phone: clampStr(phone.trim(), 24, ''),
      message: cleanMessage,
      status: 'New',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'inquiries');
  }
}

export async function updateInquiryStatusInFirestore(
  inquiryId: string,
  status: 'New' | 'Resolved'
): Promise<void> {
  const safeId = sanitizeDocId(inquiryId, 'inq');
  const batch = writeBatch(db);
  batch.update(doc(db, 'inquiries', safeId), {
    status,
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `inquiries/${safeId}`);
  }
}
