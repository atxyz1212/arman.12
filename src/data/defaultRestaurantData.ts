export type MenuCategory =
  | 'Non-Veg Specials'
  | 'Biryani & Fry'
  | 'Rotla & Roti'
  | 'Chhaas & Papad';

export interface MenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  halfPrice?: number;
  portionLabel?: string;
  description: string;
  image: string;
  spiceLevel: 'Mild' | 'Medium' | 'Spicy';
  isBestseller: boolean;
  isAvailable: boolean;
}

export interface GalleryItem {
  id: string;
  caption: string;
  image: string;
}

export interface FeatureHighlight {
  id: string;
  title: string;
  description: string;
  icon: 'flame' | 'shield' | 'clock' | 'truck' | 'utensils' | 'sparkles';
}

export interface CustomerReview {
  id: string;
  author: string;
  rating: number;
  comment: string;
  dateLabel: string;
}

export interface CustomerInquiry {
  id: string;
  name: string;
  phone: string;
  message: string;
  createdAt: string;
  status: 'New' | 'Resolved';
}

export interface StoreSettings {
  name: string;
  shortName: string;
  city: string;
  promoTag: string;
  showPromoTag: boolean;
  announcementEnabled: boolean;
  announcementText: string;
  warmLighting: boolean;
  showMenuSection: boolean;
  showFeaturesSection: boolean;
  showLocationSection: boolean;
  showGallerySection: boolean;
  showReviewsSection: boolean;
  showStickyBar: boolean;
  enableWhatsappOrdering: boolean;
  deliveryNote: string;
  isOpen: boolean;
  statusBadgeText: string;
  hoursSummary: string;
  heroHeadline: string;
  heroSubtitle: string;
  heroImage: string;
  address: string;
  phone: string;
  whatsappNumber: string;
  mapsShareUrl: string;
  latitude: number;
  longitude: number;
  landmarkStep1: string;
  landmarkStep2: string;
  brandStory: string;
  specialtiesText: string;
  hoursDetailsText: string;
  footerCardTitle: string;
  footerCardSubtitle: string;
  themeId: string;
  themeAnimationEnabled: boolean;
  adminPin: string;
}

export interface RestaurantData {
  settings: StoreSettings;
  categories: string[];
  menu: MenuItem[];
  gallery: GalleryItem[];
  features: FeatureHighlight[];
  reviews: CustomerReview[];
  inquiries: CustomerInquiry[];
}

export const GENERATED_IMAGES = {
  heroStorefront: '/src/assets/images/hero_arman_storefront_1796986666848.jpg',
  muttonCurry: '/src/assets/images/dish_mutton_curry_1796998685930.jpg',
  jhingaPrawns: '/src/assets/images/dish_jhinga_prawns_1796998686062.jpg',
  machhiFish: '/src/assets/images/dish_machhi_fish_1796998688244.jpg',
  bajraRotlaRoti: '/src/assets/images/dish_bajra_rotla_roti_1796998687798.jpg',
  chhaasPapad: '/src/assets/images/dish_chhaas_papad_1796998687347.jpg',
  tandooriGrill: '/src/assets/images/dish_tandoori_grill_1796986668043.jpg',
  crispyFried: '/src/assets/images/dish_crispy_fried_1796986668572.jpg',
  chickenBiryani: '/src/assets/images/dish_chicken_biryani_1796986668832.jpg',
  diningCounter: '/src/assets/images/gallery_dining_counter_1796986668495.jpg',
  butterChicken: '/src/assets/images/dish_butter_chicken_naan_1796986671894.jpg',
};

export const DEFAULT_RESTAURANT_DATA: RestaurantData = {
  settings: {
    name: 'ARMAN CHICKEN POINT',
    shortName: 'ACP',
    city: 'SIHOR',
    promoTag: 'Ghar Jaisa Khana',
    showPromoTag: true,
    announcementEnabled: false,
    announcementText:
      'Ham Ghar Jaisa Khana Khilate Hain · Home-Made Style Mutton, Jhinga, Machhi, Chicken & Bajra Rotla',
    warmLighting: true,
    showMenuSection: true,
    showFeaturesSection: false,
    showLocationSection: true,
    showGallerySection: true,
    showReviewsSection: true,
    showStickyBar: true,
    enableWhatsappOrdering: true,
    deliveryNote:
      '100% Home-Made Style Non-Veg · Dine-In & Hot Takeaway in Sihor · Order Direct on WhatsApp',
    isOpen: true,
    statusBadgeText: 'Open now · till 11 PM',
    hoursSummary: 'Today: 11 AM - 11 PM',
    heroHeadline: 'VISIT OUR RESTAURANT IN SIHOR',
    heroSubtitle:
      'Ham Ghar Jaisa Khana Khilate Hain! Enjoy authentic home-made style Mutton, Jhinga, Machhi, Chicken, Chicken Biryani, Leg Piece, Chicken Dana, Desi Bajra Rotla, Roti, Chhaas & Papad — cooked fresh like home.',
    heroImage: GENERATED_IMAGES.heroStorefront,
    address: 'Lilapir Vistar, Sihor, Tana Road, Arman Hotel',
    phone: '+91 72269 78918',
    whatsappNumber: '917226978918',
    mapsShareUrl: 'https://share.google/raJUhXkCgz4ekUVcy',
    latitude: 21.7051,
    longitude: 71.9616,
    landmarkStep1: 'Come to Tana Road, Sihor',
    landmarkStep2: 'Lilapir Vistar, Arman Hotel',
    brandStory:
      'Ham Ghar Jaisa Khana Khilate Hain — at Arman Chicken Point, every non-veg dish is prepared in pure home-made style with hand-ground spices, clean kitchen hygiene, and zero shortcuts. From slow-cooked Mutton, Jhinga, Machhi, and Chicken curry to Chicken Biryani, Leg Piece, Chicken Dana, and hot Bajra Rotla with Chhaas & Papad, taste true ghar ka khana in Sihor.',
    specialtiesText:
      'Home-Made Style Mutton, Jhinga, Machhi & Chicken · Fresh Chicken Biryani, Leg Piece & Chicken Dana · Desi Bajra Rotla & Tawa Roti · Chilled Masala Chhaas & Roasted Papad.',
    hoursDetailsText:
      'Monday to Sunday: 11:00 AM – 11:00 PM. Home-made style family meals, bulk party orders, and takeaway packs available on call or WhatsApp (+91 72269 78918).',
    footerCardTitle: 'Visit Arman Chicken Point',
    footerCardSubtitle: 'Sihor · Ghar jaisa home-made non-veg',
    themeId: 'classic-crimson',
    themeAnimationEnabled: true,
    adminPin: '7891',
  },
  categories: ['Non-Veg Specials', 'Biryani & Fry', 'Rotla & Roti', 'Chhaas & Papad'],
  menu: [
    {
      id: 'item-mutton',
      name: 'Mutton',
      category: 'Non-Veg Specials',
      price: 380,
      halfPrice: 200,
      portionLabel: 'Half / Full',
      description:
        'Home-made style tender mutton slow-cooked in rich ghar ka masala gravy with fresh ginger, garlic, and whole spices.',
      image: GENERATED_IMAGES.muttonCurry,
      spiceLevel: 'Medium',
      isBestseller: true,
      isAvailable: true,
    },
    {
      id: 'item-jhinga',
      name: 'Jhinga',
      category: 'Non-Veg Specials',
      price: 360,
      halfPrice: 200,
      portionLabel: 'Half / Full',
      description:
        'Fresh coastal jhinga (prawns) cooked home-style with caramelized onions, garlic, tomatoes, and traditional Kathiyawadi spices.',
      image: GENERATED_IMAGES.jhingaPrawns,
      spiceLevel: 'Spicy',
      isBestseller: true,
      isAvailable: true,
    },
    {
      id: 'item-machhi',
      name: 'Machhi',
      category: 'Non-Veg Specials',
      price: 280,
      halfPrice: 160,
      portionLabel: 'Half / Full',
      description:
        'Fresh fish (machhi) prepared in authentic home-made style curry or crisp tawa fry with lemon and curry leaves.',
      image: GENERATED_IMAGES.machhiFish,
      spiceLevel: 'Medium',
      isBestseller: false,
      isAvailable: true,
    },
    {
      id: 'item-chicken',
      name: 'Chicken',
      category: 'Non-Veg Specials',
      price: 250,
      halfPrice: 140,
      portionLabel: 'Half / Full',
      description:
        'Ghar jaisa desi chicken masala simmered in homestyle onion-tomato gravy — pairs best with Bajra Rotla or Roti.',
      image: GENERATED_IMAGES.butterChicken,
      spiceLevel: 'Medium',
      isBestseller: true,
      isAvailable: true,
    },
    {
      id: 'item-chicken-biryani',
      name: 'Chicken Biryani',
      category: 'Biryani & Fry',
      price: 220,
      halfPrice: 130,
      portionLabel: 'Half / Full',
      description:
        'Fragrant basmati rice slow-cooked home-style with juicy spiced chicken pieces, caramelized birista, and cool raita.',
      image: GENERATED_IMAGES.chickenBiryani,
      spiceLevel: 'Medium',
      isBestseller: true,
      isAvailable: true,
    },
    {
      id: 'item-chicken-leg-piece',
      name: 'Chicken Leg Piece',
      category: 'Biryani & Fry',
      price: 220,
      halfPrice: 120,
      portionLabel: '1 Pc / 2 Pcs',
      description:
        'Juicy whole chicken leg piece marinated in home-made spices and roasted/fried crisp with mint chutney and onion.',
      image: GENERATED_IMAGES.tandooriGrill,
      spiceLevel: 'Spicy',
      isBestseller: true,
      isAvailable: true,
    },
    {
      id: 'item-chicken-dana',
      name: 'Chicken Dana',
      category: 'Biryani & Fry',
      price: 240,
      halfPrice: 130,
      portionLabel: 'Half / Full',
      description:
        'Crunchy, masala-coated boneless chicken dana fried golden and tossed with desi spice mix and lemon.',
      image: GENERATED_IMAGES.crispyFried,
      spiceLevel: 'Spicy',
      isBestseller: true,
      isAvailable: true,
    },
    {
      id: 'item-rotla',
      name: 'Rotla',
      category: 'Rotla & Roti',
      price: 30,
      portionLabel: '1 Pc · Bajra Rotla',
      description:
        'Hot hand-patted desi bajra rotla served fresh from the tawa — the classic Kathiyawadi partner for Mutton, Jhinga & Chicken.',
      image: GENERATED_IMAGES.bajraRotlaRoti,
      spiceLevel: 'Mild',
      isBestseller: true,
      isAvailable: true,
    },
    {
      id: 'item-roti',
      name: 'Roti',
      category: 'Rotla & Roti',
      price: 15,
      portionLabel: '1 Pc · Tawa Roti',
      description:
        'Soft, fresh whole-wheat ghar jaisi tawa roti served hot alongside your non-veg curry.',
      image: GENERATED_IMAGES.bajraRotlaRoti,
      spiceLevel: 'Mild',
      isBestseller: false,
      isAvailable: true,
    },
    {
      id: 'item-chhaas',
      name: 'Chhaas',
      category: 'Chhaas & Papad',
      price: 25,
      portionLabel: '1 Glass',
      description:
        'Chilled home-made masala chhaas (buttermilk) topped with roasted jeera, black salt, and fresh mint.',
      image: GENERATED_IMAGES.chhaasPapad,
      spiceLevel: 'Mild',
      isBestseller: false,
      isAvailable: true,
    },
    {
      id: 'item-papad',
      name: 'Papad',
      category: 'Chhaas & Papad',
      price: 20,
      portionLabel: '1 Pc',
      description:
        'Crispy roasted urad papad served fresh with every home-style non-veg thali or dish.',
      image: GENERATED_IMAGES.chhaasPapad,
      spiceLevel: 'Mild',
      isBestseller: false,
      isAvailable: true,
    },
  ],
  gallery: [
    {
      id: 'gal-1',
      caption: 'Home-Style Mutton Handi',
      image: GENERATED_IMAGES.muttonCurry,
    },
    {
      id: 'gal-2',
      caption: 'Fresh Jhinga Masala',
      image: GENERATED_IMAGES.jhingaPrawns,
    },
    {
      id: 'gal-3',
      caption: 'Machhi Fry & Curry',
      image: GENERATED_IMAGES.machhiFish,
    },
    {
      id: 'gal-4',
      caption: 'Desi Bajra Rotla & Roti',
      image: GENERATED_IMAGES.bajraRotlaRoti,
    },
    {
      id: 'gal-5',
      caption: 'Chicken Biryani & Dana',
      image: GENERATED_IMAGES.chickenBiryani,
    },
    {
      id: 'gal-6',
      caption: 'Dining & Order Counter',
      image: GENERATED_IMAGES.diningCounter,
    },
  ],
  features: [],
  reviews: [
    {
      id: 'rev-1',
      author: 'Sohil Pathan',
      rating: 5,
      comment:
        'Bilkul ghar jaisa swad! Mutton aur Bajra Rotla combo Tana Road Sihor mein sabse best hai.',
      dateLabel: 'Sihor Local',
    },
    {
      id: 'rev-2',
      author: 'Imranbhai Vora',
      rating: 5,
      comment:
        'Jhinga, Machhi aur Chicken Dana ekdum fresh aur home-made style milta hai. Chhaas & Papad ke sath mazaa aa jata hai.',
      dateLabel: 'Verified Guest',
    },
  ],
  inquiries: [],
};
