export interface DayHours {
  day: string;
  value: string;
}

export interface ShopDetails {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  instagram: string;
  mapsUrl: string;
  rating: string;
  reviews: string;
  founder: string;
  about: string;
  menuNote: string;
  hours: DayHours[];
}

export interface MenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  available: boolean;
}

export interface GalleryItem {
  id: string;
  kind: 'photo' | 'video';
  src: string;
  caption: string;
  href: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  phone: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface OrderLine {
  id: string;
  name: string;
  price: number;
  qty: number;
}

export type OrderStatus = 'Naya' | 'Confirm' | 'Done';

export interface ShopOrder {
  id: string;
  createdAt: string;
  customer: string;
  phone: string;
  note: string;
  items: OrderLine[];
  total: number;
  status: OrderStatus;
}

export interface CartLine extends OrderLine {
  category: string;
}
