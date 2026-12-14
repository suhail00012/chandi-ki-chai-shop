import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { DAYS, DEFAULT_GALLERY, DEFAULT_MENU, DEFAULT_SHOP } from './data';
import type {
  ContactMessage,
  GalleryItem,
  MenuItem,
  OrderStatus,
  ShopDetails,
  ShopOrder,
} from './types';

const SHOP_KEY = 'ckc-shop-v1';
const MENU_KEY = 'ckc-shop-menu-v1';
const GALLERY_KEY = 'ckc-shop-gallery-v1';
const MESSAGES_KEY = 'ckc-shop-messages-v1';
const ORDERS_KEY = 'ckc-shop-orders-v1';

const ORDER_STATUSES: OrderStatus[] = ['Naya', 'Confirm', 'Done'];

const read = (key: string): unknown => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
};

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function loadShop(): ShopDetails {
  const fallback = clone(DEFAULT_SHOP);
  const stored = read(SHOP_KEY);
  if (!stored || typeof stored !== 'object') return fallback;
  const source = stored as Partial<ShopDetails>;
  const next: ShopDetails = { ...fallback };
  (Object.keys(fallback) as (keyof ShopDetails)[]).forEach((key) => {
    if (key === 'hours') return;
    const value = source[key];
    if (typeof value === 'string') next[key] = value;
  });
  if (Array.isArray(source.hours)) {
    const rows = source.hours.filter(
      (row): row is { day: string; value: string } =>
        Boolean(row) &&
        typeof row === 'object' &&
        typeof (row as { day?: unknown }).day === 'string' &&
        typeof (row as { value?: unknown }).value === 'string',
    );
    if (rows.length > 0) {
      next.hours = DAYS.map((day) => ({
        day,
        value: rows.find((row) => row.day === day)?.value ?? 'Open 24 hours',
      }));
    }
  }
  return next;
}

function loadMenu(): MenuItem[] {
  const stored = read(MENU_KEY);
  if (!Array.isArray(stored)) return clone(DEFAULT_MENU);
  const items = stored
    .filter((value): value is Partial<MenuItem> => Boolean(value) && typeof value === 'object')
    .filter(
      (value) =>
        typeof value.id === 'string' &&
        typeof value.name === 'string' &&
        typeof value.category === 'string' &&
        typeof value.price === 'number' &&
        Number.isFinite(value.price),
    )
    .map<MenuItem>((value) => ({
      id: value.id as string,
      name: value.name as string,
      category: (value.category as string).trim() || 'Chai',
      price: Math.max(0, Math.round(value.price as number)),
      description: typeof value.description === 'string' ? value.description : '',
      available: value.available !== false,
    }));
  return items;
}

function loadGallery(): GalleryItem[] {
  const stored = read(GALLERY_KEY);
  if (!Array.isArray(stored)) return clone(DEFAULT_GALLERY);
  const items = stored
    .filter((value): value is Partial<GalleryItem> => Boolean(value) && typeof value === 'object')
    .filter(
      (value) =>
        typeof value.id === 'string' &&
        typeof value.src === 'string' &&
        typeof value.caption === 'string',
    )
    .map<GalleryItem>((value) => ({
      id: value.id as string,
      kind: value.kind === 'video' ? 'video' : 'photo',
      src: value.src as string,
      caption: value.caption as string,
      href: typeof value.href === 'string' ? value.href : '',
    }));
  return items;
}

function loadMessages(): ContactMessage[] {
  const stored = read(MESSAGES_KEY);
  if (!Array.isArray(stored)) return [];
  return stored
    .filter((value): value is Partial<ContactMessage> => Boolean(value) && typeof value === 'object')
    .filter(
      (value) =>
        typeof value.id === 'string' &&
        typeof value.name === 'string' &&
        typeof value.message === 'string',
    )
    .map<ContactMessage>((value) => ({
      id: value.id as string,
      name: value.name as string,
      phone: typeof value.phone === 'string' ? value.phone : '',
      message: value.message as string,
      createdAt: typeof value.createdAt === 'string' ? value.createdAt : new Date().toISOString(),
      read: value.read === true,
    }));
}

function loadOrders(): ShopOrder[] {
  const stored = read(ORDERS_KEY);
  if (!Array.isArray(stored)) return [];
  return stored
    .filter((value): value is Partial<ShopOrder> => Boolean(value) && typeof value === 'object')
    .filter(
      (value) =>
        typeof value.id === 'string' &&
        typeof value.customer === 'string' &&
        typeof value.total === 'number' &&
        Array.isArray(value.items),
    )
    .map<ShopOrder>((value) => ({
      id: value.id as string,
      createdAt: typeof value.createdAt === 'string' ? value.createdAt : new Date().toISOString(),
      customer: value.customer as string,
      phone: typeof value.phone === 'string' ? value.phone : '',
      note: typeof value.note === 'string' ? value.note : '',
      items: (value.items as ShopOrder['items']).filter(
        (line) => line && typeof line.id === 'string' && typeof line.price === 'number',
      ),
      total: Math.max(0, Math.round(value.total as number)),
      status: ORDER_STATUSES.includes(value.status as OrderStatus)
        ? (value.status as OrderStatus)
        : 'Naya',
    }));
}

interface ShopContextValue {
  shop: ShopDetails;
  menu: MenuItem[];
  gallery: GalleryItem[];
  messages: ContactMessage[];
  orders: ShopOrder[];
  saveShop: (next: ShopDetails) => void;
  resetShop: () => void;
  addMenuItem: (item: MenuItem) => void;
  updateMenuItem: (id: string, patch: Partial<MenuItem>) => void;
  deleteMenuItem: (id: string) => void;
  addGalleryItem: (item: GalleryItem) => void;
  updateGalleryItem: (id: string, patch: Partial<GalleryItem>) => void;
  deleteGalleryItem: (id: string) => void;
  addMessage: (message: ContactMessage) => void;
  markMessageRead: (id: string, read: boolean) => void;
  deleteMessage: (id: string) => void;
  addOrder: (order: ShopOrder) => void;
  updateOrderStatus: (id: string, status: OrderStatus) => void;
  deleteOrder: (id: string) => void;
  clearOrders: () => void;
}

const ShopContext = createContext<ShopContextValue | null>(null);

export function ShopProvider({ children }: { children: ReactNode }) {
  const [shop, setShop] = useState<ShopDetails>(loadShop);
  const [menu, setMenu] = useState<MenuItem[]>(loadMenu);
  const [gallery, setGallery] = useState<GalleryItem[]>(loadGallery);
  const [messages, setMessages] = useState<ContactMessage[]>(loadMessages);
  const [orders, setOrders] = useState<ShopOrder[]>(loadOrders);

  useEffect(() => {
    try {
      window.localStorage.setItem(SHOP_KEY, JSON.stringify(shop));
    } catch {
      /* storage may be unavailable */
    }
  }, [shop]);

  useEffect(() => {
    try {
      window.localStorage.setItem(MENU_KEY, JSON.stringify(menu));
    } catch {
      /* storage may be unavailable */
    }
  }, [menu]);

  useEffect(() => {
    try {
      window.localStorage.setItem(GALLERY_KEY, JSON.stringify(gallery));
    } catch {
      /* storage may be unavailable */
    }
  }, [gallery]);

  useEffect(() => {
    try {
      window.localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
    } catch {
      /* storage may be unavailable */
    }
  }, [messages]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    } catch {
      /* storage may be unavailable */
    }
  }, [orders]);

  const saveShop = useCallback((next: ShopDetails) => setShop(clone(next)), []);
  const resetShop = useCallback(() => setShop(clone(DEFAULT_SHOP)), []);

  const addMenuItem = useCallback((item: MenuItem) => setMenu((current) => [...current, item]), []);
  const updateMenuItem = useCallback(
    (id: string, patch: Partial<MenuItem>) =>
      setMenu((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item))),
    [],
  );
  const deleteMenuItem = useCallback(
    (id: string) => setMenu((current) => current.filter((item) => item.id !== id)),
    [],
  );

  const addGalleryItem = useCallback(
    (item: GalleryItem) => setGallery((current) => [...current, item]),
    [],
  );
  const updateGalleryItem = useCallback(
    (id: string, patch: Partial<GalleryItem>) =>
      setGallery((current) =>
        current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      ),
    [],
  );
  const deleteGalleryItem = useCallback(
    (id: string) => setGallery((current) => current.filter((item) => item.id !== id)),
    [],
  );

  const addMessage = useCallback(
    (message: ContactMessage) => setMessages((current) => [message, ...current]),
    [],
  );
  const markMessageRead = useCallback(
    (id: string, readState: boolean) =>
      setMessages((current) =>
        current.map((message) => (message.id === id ? { ...message, read: readState } : message)),
      ),
    [],
  );
  const deleteMessage = useCallback(
    (id: string) => setMessages((current) => current.filter((message) => message.id !== id)),
    [],
  );

  const addOrder = useCallback((order: ShopOrder) => setOrders((current) => [order, ...current]), []);
  const updateOrderStatus = useCallback(
    (id: string, status: OrderStatus) =>
      setOrders((current) =>
        current.map((order) => (order.id === id ? { ...order, status } : order)),
      ),
    [],
  );
  const deleteOrder = useCallback(
    (id: string) => setOrders((current) => current.filter((order) => order.id !== id)),
    [],
  );
  const clearOrders = useCallback(() => setOrders([]), []);

  const value = useMemo<ShopContextValue>(
    () => ({
      shop,
      menu,
      gallery,
      messages,
      orders,
      saveShop,
      resetShop,
      addMenuItem,
      updateMenuItem,
      deleteMenuItem,
      addGalleryItem,
      updateGalleryItem,
      deleteGalleryItem,
      addMessage,
      markMessageRead,
      deleteMessage,
      addOrder,
      updateOrderStatus,
      deleteOrder,
      clearOrders,
    }),
    [
      shop,
      menu,
      gallery,
      messages,
      orders,
      saveShop,
      resetShop,
      addMenuItem,
      updateMenuItem,
      deleteMenuItem,
      addGalleryItem,
      updateGalleryItem,
      deleteGalleryItem,
      addMessage,
      markMessageRead,
      deleteMessage,
      addOrder,
      updateOrderStatus,
      deleteOrder,
      clearOrders,
    ],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop(): ShopContextValue {
  const context = useContext(ShopContext);
  if (!context) throw new Error('useShop must be used inside ShopProvider');
  return context;
}
