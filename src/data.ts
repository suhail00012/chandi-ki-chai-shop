import type { GalleryItem, MenuItem, ShopDetails } from './types';

export const DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export const DEFAULT_SHOP: ShopDetails = {
  name: 'Chandi Ki Chai',
  tagline: 'Chandi ki garma-garam chai — ek cup, full sukoon.',
  address: '72Q3+PG9, Majra, Dehradun, Uttarakhand 248171',
  phone: '8077435448',
  whatsapp: '8077435448',
  email: '',
  instagram: '@chandikichai',
  mapsUrl: 'https://share.google/fYT0mbFSmgtTnwItc',
  rating: '4.8',
  reviews: '35',
  founder: 'Samar Roy',
  about:
    'Chandi Ki Chai Majra, Dehradun mein chai lovers ke liye ek chhoti si jagah hai. Garam chai, doston ke saath baithak aur roz ki thakan ka ilaaj — sab yahan milta hai. Hamari chai mein adrak, elaichi aur thoda sa pyaar, teeno barabar milte hain. Subah ki pehli sip se lekar raat ki aakhri baithak tak, kettle hamesha garam rehti hai.',
  menuNote:
    'Sab kuch order par taiyaar — garam chai, makkhan wala bun aur taaza snacks. Aapke hisaab se kam ya zyada adrak bhi bana denge.',
  hours: DAYS.map((day) => ({ day, value: 'Open 24 hours' })),
};

export const DEFAULT_MENU: MenuItem[] = [
  {
    id: 'masala-chai',
    name: 'Masala Chai',
    category: 'Chai',
    price: 25,
    description: 'Adrak, elaichi aur garam masala — ghar jaisa kadak blend.',
    available: true,
  },
  {
    id: 'kulhad-chai',
    name: 'Kulhad Chai',
    category: 'Chai',
    price: 30,
    description: 'Matke ki khushbu ke saath garam chai, ek dum desi style.',
    available: true,
  },
  {
    id: 'special-malai-chai',
    name: 'Special Malai Chai',
    category: 'Chai',
    price: 45,
    description: 'Upar se malai aur badam — mehmano wali chai.',
    available: true,
  },
  {
    id: 'adrak-chai',
    name: 'Adrak Chai',
    category: 'Chai',
    price: 25,
    description: 'Taazi adrak ki warmth, sardi ho ya na ho.',
    available: true,
  },
  {
    id: 'bun-maska',
    name: 'Bun Maska',
    category: 'Snacks',
    price: 40,
    description: 'Garam bun par makkhan — chai ka sabse purana dost.',
    available: true,
  },
  {
    id: 'braid-omlette',
    name: 'Braid Omlette',
    category: 'Snacks',
    price: 50,
    description: 'Double egg, pyaaz aur hari mirch ke saath.',
    available: true,
  },
  {
    id: 'maggi',
    name: 'Masala Maggi',
    category: 'Snacks',
    price: 60,
    description: 'Chai ke saath best — thoda extra masala.',
    available: true,
  },
  {
    id: 'toast',
    name: 'Butter Toast',
    category: 'Snacks',
    price: 35,
    description: 'Crispy toast, makkhan aur chai.',
    available: true,
  },
];

export const DEFAULT_GALLERY: GalleryItem[] = [
  {
    id: 'night-view',
    kind: 'photo',
    src: 'assets/shop-night.svg',
    caption: 'Chandi Ki Chai — raat ka view',
    href: '',
  },
  {
    id: 'seating',
    kind: 'photo',
    src: 'assets/shop-seating.svg',
    caption: 'Shop par chai ki baithak',
    href: '',
  },
  {
    id: 'counter',
    kind: 'photo',
    src: 'assets/shop-counter.svg',
    caption: 'Chandi Ki Chai counter',
    href: '',
  },
  {
    id: 'video',
    kind: 'video',
    src: 'assets/shop-video.svg',
    caption: 'Video dekhein — Google profile par khulega',
    href: 'https://share.google/fYT0mbFSmgtTnwItc',
  },
];
