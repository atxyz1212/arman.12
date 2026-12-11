export type MenuCategory =
  | 'Tandoori & Grill'
  | 'Crispy Fried'
  | 'Biryani & Rice'
  | 'Gravy & Curries'
  | 'Rolls & Combos';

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
  adminPin: string;
}

export interface RestaurantData {
  settings: StoreSettings;
  categories: string[];
  menu: MenuItem[];
  gallery: GalleryItem[];
  inquiries: CustomerInquiry[];
}

export const GENERATED_IMAGES = {
  heroStorefront: '/src/assets/images/hero_arman_storefront_1796986666848.jpg',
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
    promoTag: 'Fresh Halal & Hot',
    showPromoTag: true,
    isOpen: true,
    statusBadgeText: 'Open now · till 11 PM',
    hoursSummary: 'Today: 11 AM - 11 PM',
    heroHeadline: 'VISIT OUR RESTAURANT IN SIHOR',
    heroSubtitle:
      'Taste smoky charcoal tandoori, golden crispy chicken, and fragrant dum biryani made fresh to order. Dine in with family or order hot takeaway straight to your WhatsApp.',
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
      'Authentic flavors and fresh halal cuts define Arman Chicken Point. Prepared daily with hand-roasted spices, pure butter, and sizzling charcoal tandoor heat, we serve Sihor’s favorite chicken platters, crispy fry, and handi biryani—fresh from our kitchen to your table.',
    specialtiesText:
      '100% Fresh Halal Chicken · Charcoal Tandoor Roasted · Crispy Golden Fry · Authentic Dum Biryani · Hygienic Family Dining & Fast Takeaway.',
    hoursDetailsText:
      'Monday to Sunday: 11:00 AM – 11:00 PM. Bulk party orders, family packs, and wedding catering inquiries available on call or WhatsApp (+91 72269 78918).',
    footerCardTitle: 'Visit Arman Chicken Point',
    footerCardSubtitle: 'Sihor · Fresh food & fast takeaway',
    adminPin: '7891',
  },
  categories: [
    'Tandoori & Grill',
    'Crispy Fried',
    'Biryani & Rice',
    'Gravy & Curries',
    'Rolls & Combos',
  ],
  menu: [
    {
      id: 'item-1',
      name: 'Arman Special Tandoori Chicken',
      category: 'Tandoori & Grill',
      price: 360,
      halfPrice: 190,
      portionLabel: 'Half / Full',
      description:
        'Whole chicken marinated overnight in yogurt, Kashmiri chili, and roasted spices, charred over live charcoal with butter.',
      image: GENERATED_IMAGES.tandooriGrill,
      spiceLevel: 'Medium',
      isBestseller: true,
      isAvailable: true,
    },
    {
      id: 'item-2',
      name: 'Smoky Chicken Tikka Platter',
      category: 'Tandoori & Grill',
      price: 240,
      portionLabel: '8 Pcs',
      description:
        'Juicy boneless chicken cubes skewered with bell peppers and onions, served hot with mint chutney and lime.',
      image: GENERATED_IMAGES.tandooriGrill,
      spiceLevel: 'Medium',
      isBestseller: true,
      isAvailable: true,
    },
    {
      id: 'item-3',
      name: 'Crispy Fried Chicken Bucket',
      category: 'Crispy Fried',
      price: 290,
      halfPrice: 160,
      portionLabel: '4 Pcs / 8 Pcs',
      description:
        'Extra-crunchy seasoned drumsticks and wings fried golden brown, paired with signature spicy garlic dip.',
      image: GENERATED_IMAGES.crispyFried,
      spiceLevel: 'Mild',
      isBestseller: true,
      isAvailable: true,
    },
    {
      id: 'item-4',
      name: 'Spicy Chicken Lollypop',
      category: 'Crispy Fried',
      price: 210,
      portionLabel: '6 Pcs',
      description:
        'Crispy chicken wings tossed in fiery Schezwan garlic glaze and toasted sesame seeds.',
      image: GENERATED_IMAGES.crispyFried,
      spiceLevel: 'Spicy',
      isBestseller: false,
      isAvailable: true,
    },
    {
      id: 'item-5',
      name: 'Royal Chicken Dum Biryani',
      category: 'Biryani & Rice',
      price: 220,
      halfPrice: 130,
      portionLabel: 'Half / Full',
      description:
        'Long-grain saffron basmati rice slow-cooked on dum with tender spiced chicken, crispy birista onions, and cool raita.',
      image: GENERATED_IMAGES.chickenBiryani,
      spiceLevel: 'Medium',
      isBestseller: true,
      isAvailable: true,
    },
    {
      id: 'item-6',
      name: 'Tandoori Chicken Tikka Biryani',
      category: 'Biryani & Rice',
      price: 260,
      portionLabel: 'Full Handi',
      description:
        'Charcoal-roasted chicken tikka layered inside fragrant spiced biryani rice with fresh mint.',
      image: GENERATED_IMAGES.chickenBiryani,
      spiceLevel: 'Spicy',
      isBestseller: false,
      isAvailable: true,
    },
    {
      id: 'item-7',
      name: 'Butter Chicken Masala & Garlic Naan',
      category: 'Gravy & Curries',
      price: 270,
      portionLabel: 'Bowl + 2 Naan',
      description:
        'Velvety tomato-cashew gravy simmered with tandoori chicken pieces, finished with fresh cream and 2 butter garlic naans.',
      image: GENERATED_IMAGES.butterChicken,
      spiceLevel: 'Mild',
      isBestseller: true,
      isAvailable: true,
    },
    {
      id: 'item-8',
      name: 'Arman Kadai Chicken',
      category: 'Gravy & Curries',
      price: 250,
      portionLabel: 'Full Plate',
      description:
        'Rich homestyle chicken cooked with crushed coriander seeds, ginger juliennes, tomatoes, and green chilies.',
      image: GENERATED_IMAGES.butterChicken,
      spiceLevel: 'Spicy',
      isBestseller: false,
      isAvailable: true,
    },
    {
      id: 'item-9',
      name: 'Loaded Chicken Tikka Roll',
      category: 'Rolls & Combos',
      price: 120,
      portionLabel: 'Jumbo Wrap',
      description:
        'Warm flaky paratha stuffed with smoky chicken tikka, crunchy onions, mint mayo, and chaat masala.',
      image: GENERATED_IMAGES.tandooriGrill,
      spiceLevel: 'Medium',
      isBestseller: false,
      isAvailable: true,
    },
    {
      id: 'item-10',
      name: 'Arman Family Feast Combo',
      category: 'Rolls & Combos',
      price: 699,
      portionLabel: 'Serves 4',
      description:
        '1 Full Tandoori Chicken, 1 Full Dum Biryani, 4 Crispy Drumsticks, 2 Garlic Naan, chutneys, and soft drinks.',
      image: GENERATED_IMAGES.chickenBiryani,
      spiceLevel: 'Medium',
      isBestseller: true,
      isAvailable: true,
    },
  ],
  gallery: [
    {
      id: 'gal-1',
      caption: 'Live Tandoor',
      image: GENERATED_IMAGES.tandooriGrill,
    },
    {
      id: 'gal-2',
      caption: 'Crispy Fry Counter',
      image: GENERATED_IMAGES.crispyFried,
    },
    {
      id: 'gal-3',
      caption: 'Dum Biryani Handi',
      image: GENERATED_IMAGES.chickenBiryani,
    },
    {
      id: 'gal-4',
      caption: 'Dining & Order Counter',
      image: GENERATED_IMAGES.diningCounter,
    },
    {
      id: 'gal-5',
      caption: 'Rich Gravy & Naan',
      image: GENERATED_IMAGES.butterChicken,
    },
  ],
  inquiries: [],
};
