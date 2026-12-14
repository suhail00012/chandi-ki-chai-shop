import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock,
  Coffee,
  Copy,
  ExternalLink,
  Images,
  Instagram,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Play,
  Plus,
  Send,
  ShoppingBag,
  Star,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useShop } from '../store';
import type { CartLine, ContactMessage, GalleryItem, ShopOrder } from '../types';
import {
  buildContactText,
  buildOrderText,
  formatINR,
  instagramHref,
  orderLinesTotal,
  phoneHref,
  safeHref,
  safeImageSrc,
  todayName,
  uid,
  whatsappHref,
} from '../utils';

const cartCount = (cart: Record<string, number>): number =>
  Object.values(cart).reduce((sum, qty) => sum + qty, 0);

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const area = document.createElement('textarea');
      area.value = value;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function CupLogo({ small = false }: { small?: boolean }) {
  return (
    <span className={small ? 'cup-logo cup-logo--sm' : 'cup-logo'} aria-hidden="true">
      <Coffee strokeWidth={2.1} />
    </span>
  );
}

function RatingPill({ compact = false }: { compact?: boolean }) {
  const { shop } = useShop();
  const href = safeHref(shop.mapsUrl);
  const content = (
    <>
      <Star className="star" fill="currentColor" strokeWidth={0} />
      <span>
        Google par <strong>{shop.rating || '4.8'}</strong> ★ · {shop.reviews || '0'} reviews
      </span>
      <ArrowUpRight className="pill-arrow" strokeWidth={2} />
    </>
  );
  return href ? (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={compact ? 'rating-pill rating-pill--sm' : 'rating-pill'}
    >
      {content}
    </a>
  ) : (
    <span className={compact ? 'rating-pill rating-pill--sm' : 'rating-pill'}>{content}</span>
  );
}

function Header({ onAdmin }: { onAdmin: () => void }) {
  const { shop } = useShop();
  return (
    <header className="site-header">
      <a href="#top" className="brand" aria-label={`${shop.name} — top`}>
        <CupLogo />
        <span className="brand-name">{shop.name}</span>
      </a>
      <button type="button" className="admin-btn" onClick={onAdmin}>
        <Lock strokeWidth={2.2} />
        Admin
      </button>
    </header>
  );
}

function ContactCard() {
  const { shop } = useShop();
  const maps = safeHref(shop.mapsUrl);
  const instagram = instagramHref(shop.instagram);
  return (
    <section className="card contact-card" id="contact">
      <h2 className="card-title">Shop ki details</h2>
      <ul className="contact-list">
        <li>
          <span className="contact-icon">
            <MapPin strokeWidth={2} />
          </span>
          <div>
            <span className="contact-label">Address</span>
            <p className="contact-value">{shop.address}</p>
          </div>
        </li>
        <li>
          <span className="contact-icon">
            <Phone strokeWidth={2} />
          </span>
          <div>
            <span className="contact-label">Phone</span>
            <a className="contact-value contact-link" href={phoneHref(shop.phone)}>
              {shop.phone || 'Jald update hoga'}
            </a>
          </div>
        </li>
        <li>
          <span className="contact-icon">
            <MessageCircle strokeWidth={2} />
          </span>
          <div>
            <span className="contact-label">WhatsApp</span>
            <a
              className="contact-value contact-link"
              href={safeHref(whatsappHref(shop, `Namaste ${shop.name}!`))}
              target="_blank"
              rel="noreferrer"
            >
              {shop.whatsapp || shop.phone || 'Jald update hoga'}
            </a>
          </div>
        </li>
        <li>
          <span className="contact-icon">
            <Mail strokeWidth={2} />
          </span>
          <div>
            <span className="contact-label">Email</span>
            {shop.email ? (
              <a className="contact-value contact-link" href={`mailto:${shop.email}`}>
                {shop.email}
              </a>
            ) : (
              <p className="contact-value contact-value--muted">Jald update hoga</p>
            )}
          </div>
        </li>
        {instagram && (
          <li>
            <span className="contact-icon">
              <Instagram strokeWidth={2} />
            </span>
            <div>
              <span className="contact-label">Instagram</span>
              <a
                className="contact-value contact-link"
                href={instagram}
                target="_blank"
                rel="noreferrer"
              >
                {shop.instagram}
              </a>
            </div>
          </li>
        )}
      </ul>
      {maps && (
        <a className="btn btn-gold btn-block" href={maps} target="_blank" rel="noreferrer">
          <Send strokeWidth={2} />
          Google Maps par dekhein
        </a>
      )}
    </section>
  );
}

function MessageForm() {
  const { shop, addMessage } = useShop();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState<{ url: string; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) {
      setError('Apna naam likhein.');
      return;
    }
    if (!message.trim()) {
      setError('Message likhein — chai, party ya koi sawaal.');
      return;
    }
    const entry: ContactMessage = {
      id: uid('msg'),
      name: name.trim(),
      phone: phone.trim(),
      message: message.trim(),
      createdAt: new Date().toISOString(),
      read: false,
    };
    addMessage(entry);
    const text = buildContactText(shop, entry);
    const url = whatsappHref(shop, text);
    window.open(url, '_blank', 'noopener,noreferrer');
    setSent({ url, text });
    setCopied(false);
    setName('');
    setPhone('');
    setMessage('');
    setError('');
  };

  return (
    <section className="card message-card">
      <h2 className="card-title">Message bhejein</h2>
      <p className="card-copy">Bulk order, party chai ya koi sawaal — yahan likh dein.</p>
      <form onSubmit={submit} noValidate>
        <label className="field">
          <span className="field-label">
            Aapka naam <em>*</em>
          </span>
          <input
            className="input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Naam"
            autoComplete="name"
          />
        </label>
        <label className="field">
          <span className="field-label">Phone number</span>
          <input
            className="input"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="98XXXXXXXX"
            inputMode="tel"
            autoComplete="tel"
          />
        </label>
        <label className="field">
          <span className="field-label">
            Message <em>*</em>
          </span>
          <textarea
            className="input input--area"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Apna message likhein…"
            rows={3}
          />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button className="btn btn-gold btn-block" type="submit">
          <Send strokeWidth={2} />
          Message bhejein
        </button>
      </form>

      {sent && (
        <div className="success-box">
          <p className="success-title">
            <Check strokeWidth={2.4} /> Message save ho gaya!
          </p>
          <p className="success-copy">
            WhatsApp khul raha hai. Na khule to neeche se bhej dein.
          </p>
          <div className="success-actions">
            <a className="btn btn-green" href={sent.url} target="_blank" rel="noreferrer">
              <MessageCircle strokeWidth={2} /> WhatsApp kholen
            </a>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={async () => {
                const ok = await copyText(sent.text);
                setCopied(ok);
              }}
            >
              {copied ? <Check strokeWidth={2.2} /> : <Copy strokeWidth={2} />}
              {copied ? 'Copy ho gaya' : 'Copy karein'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function Gallery({ onOpen }: { onOpen: (item: GalleryItem) => void }) {
  const { shop, gallery } = useShop();
  return (
    <section className="gallery-section">
      <div className="section-heading">
        <h2 className="section-title">
          <Images strokeWidth={2.1} /> Gallery
        </h2>
      </div>
      <p className="section-copy">Shop ki asli photos aur video — Google profile se.</p>
      {gallery.length === 0 ? (
        <div className="empty-card">Photo jald aa rahi hai.</div>
      ) : (
        <div className="gallery-grid">
          {gallery.map((item) => {
            const src = safeImageSrc(item.src) || 'assets/shop-night.svg';
            const href = safeHref(item.href || shop.mapsUrl);
            if (item.kind === 'video' && href) {
              return (
                <a
                  key={item.id}
                  className="gallery-card gallery-card--video"
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span className="gallery-media">
                    <img src={src} alt={item.caption} loading="lazy" />
                    <span className="play-badge">
                      <Play fill="currentColor" strokeWidth={0} />
                    </span>
                  </span>
                  <span className="gallery-caption">{item.caption}</span>
                </a>
              );
            }
            return (
              <button
                key={item.id}
                type="button"
                className="gallery-card"
                onClick={() => onOpen(item)}
              >
                <span className="gallery-media">
                  <img src={src} alt={item.caption} loading="lazy" />
                  {item.kind === 'video' && (
                    <span className="play-badge">
                      <Play fill="currentColor" strokeWidth={0} />
                    </span>
                  )}
                </span>
                <span className="gallery-caption">{item.caption}</span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

function HoursCard() {
  const { shop } = useShop();
  const today = todayName();
  return (
    <div className="card hours-card">
      <h3 className="card-title card-title--icon">
        <Clock strokeWidth={2.2} /> Khulne ka time
      </h3>
      <ul className="hours-list">
        {shop.hours.map((row) => (
          <li key={row.day} className={row.day === today ? 'hours-row hours-row--today' : 'hours-row'}>
            <span>{row.day}</span>
            <span className="hours-value">
              {row.day === today && <span className="today-dot" aria-hidden="true" />}
              {row.value}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function About() {
  const { shop, gallery } = useShop();
  const featured =
    gallery.find((item) => item.kind === 'photo' && safeImageSrc(item.src))?.src ||
    'assets/shop-counter.svg';
  return (
    <section className="about-section">
      <h2 className="section-title">Contact karein</h2>
      <p className="founder-line">
        Founder and CEO / <span>{shop.founder || '—'}</span>
      </p>
      <RatingPill />
      <div className="about-photo">
        <img src={safeImageSrc(featured)} alt={`${shop.name} shop`} loading="lazy" />
      </div>
      <HoursCard />
    </section>
  );
}

function Lightbox({ item, onClose }: { item: GalleryItem; onClose: () => void }) {
  const src = safeImageSrc(item.src);
  return (
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={item.caption}
      onClick={onClose}
    >
      <button type="button" className="lightbox-close" onClick={onClose} aria-label="Band karein">
        <X strokeWidth={2.2} />
      </button>
      <div className="lightbox-inner" onClick={(event) => event.stopPropagation()}>
        {src ? <img src={src} alt={item.caption} /> : null}
        <p>{item.caption}</p>
      </div>
    </div>
  );
}

function MenuAndOrder({
  cart,
  setQty,
  onCopied,
}: {
  cart: Record<string, number>;
  setQty: (id: string, qty: number) => void;
  onCopied: () => void;
}) {
  const { shop, menu, addOrder } = useShop();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [placed, setPlaced] = useState<{ url: string; text: string; id: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const categories = useMemo(() => {
    const order: string[] = [];
    menu.forEach((item) => {
      if (!order.includes(item.category)) order.push(item.category);
    });
    return order;
  }, [menu]);

  const lines: CartLine[] = useMemo(
    () =>
      menu
        .filter((item) => (cart[item.id] ?? 0) > 0)
        .map((item) => ({
          id: item.id,
          name: item.name,
          category: item.category,
          price: item.price,
          qty: cart[item.id],
        })),
    [cart, menu],
  );
  const total = orderLinesTotal(lines);
  const count = lines.reduce((sum, line) => sum + line.qty, 0);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (count === 0) {
      setError('Pehle menu se koi item chunein.');
      return;
    }
    if (!name.trim()) {
      setError('Apna naam likhein, taaki order pehchan sakein.');
      return;
    }
    const order: ShopOrder = {
      id: `CKC-${Date.now().toString(36).toUpperCase().slice(-5)}`,
      createdAt: new Date().toISOString(),
      customer: name.trim(),
      phone: phone.trim(),
      note: note.trim(),
      items: lines.map((line) => ({
        id: line.id,
        name: line.name,
        price: line.price,
        qty: line.qty,
      })),
      total,
      status: 'Naya',
    };
    addOrder(order);
    const text = buildOrderText(shop, lines, order.customer, order.phone, order.note);
    const url = whatsappHref(shop, text);
    window.open(url, '_blank', 'noopener,noreferrer');
    setPlaced({ url, text, id: order.id });
    setCopied(false);
    setError('');
    setName('');
    setPhone('');
    setNote('');
    lines.forEach((line) => setQty(line.id, 0));
  };

  return (
    <>
      <section className="menu-section" id="menu">
        <div className="section-heading">
          <h2 className="section-title">
            <UtensilsCrossed strokeWidth={2.1} /> Menu
          </h2>
        </div>
        {shop.menuNote && <p className="note-card">{shop.menuNote}</p>}

        {menu.length === 0 ? (
          <div className="empty-card">Menu jald update hoga.</div>
        ) : (
          <div className="menu-groups">
            {categories.map((category) => (
              <div key={category} className="menu-group">
                <h3 className="menu-category">{category}</h3>
                <div className="menu-list">
                  {menu
                    .filter((item) => item.category === category)
                    .map((item) => {
                      const qty = cart[item.id] ?? 0;
                      return (
                        <article
                          key={item.id}
                          className={item.available ? 'menu-item' : 'menu-item menu-item--off'}
                        >
                          <div className="menu-item-info">
                            <h4>{item.name}</h4>
                            {item.description && <p>{item.description}</p>}
                            <span className="menu-price">{formatINR(item.price)}</span>
                          </div>
                          {item.available ? (
                            <div className="stepper">
                              <button
                                type="button"
                                className="stepper-btn stepper-btn--minus"
                                onClick={() => setQty(item.id, Math.max(0, qty - 1))}
                                disabled={qty === 0}
                                aria-label={`${item.name} kam karein`}
                              >
                                <Minus strokeWidth={2.6} />
                              </button>
                              <span className="stepper-count">{qty}</span>
                              <button
                                type="button"
                                className="stepper-btn stepper-btn--plus"
                                onClick={() => setQty(item.id, qty + 1)}
                                aria-label={`${item.name} add karein`}
                              >
                                <Plus strokeWidth={2.6} />
                              </button>
                            </div>
                          ) : (
                            <span className="sold-pill">Aaj nahi</span>
                          )}
                        </article>
                      );
                    })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card order-card" id="order">
        <h2 className="card-title">Order karein</h2>
        <p className="card-copy">
          Upar menu se item chunein (+ dabayein), phir yahan se WhatsApp par order bhej dein.
        </p>

        {lines.length > 0 && (
          <ul className="order-summary">
            {lines.map((line) => (
              <li key={line.id}>
                <span>
                  {line.name} <em>× {line.qty}</em>
                </span>
                <span>{formatINR(line.price * line.qty)}</span>
              </li>
            ))}
            <li className="order-total">
              <span>Total</span>
              <span>{formatINR(total)}</span>
            </li>
          </ul>
        )}

        <form onSubmit={submit} noValidate>
          <label className="field">
            <span className="field-label">Aapka naam</span>
            <input
              className="input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Naam likhein"
              autoComplete="name"
            />
          </label>
          <label className="field">
            <span className="field-label">Phone number</span>
            <input
              className="input"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="98XXXXXXXX"
              inputMode="tel"
              autoComplete="tel"
            />
          </label>
          <label className="field">
            <span className="field-label">Note (kam cheeni, zyada adrak…)</span>
            <input
              className="input"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Koi khaas baat?"
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button className="btn btn-green btn-block" type="submit">
            <MessageCircle strokeWidth={2.2} />
            WhatsApp par order bhejein
          </button>
        </form>

        <button
          type="button"
          className="btn btn-outline btn-block"
          onClick={async () => {
            if (count === 0) {
              setError('Pehle menu se koi item chunein.');
              return;
            }
            const text =
              placed?.text ??
              buildOrderText(shop, lines, name.trim() || 'Customer', phone.trim(), note.trim());
            const ok = await copyText(text);
            setCopied(ok);
            onCopied();
          }}
        >
          {copied ? <Check strokeWidth={2.2} /> : <Copy strokeWidth={2} />}
          {copied ? 'Order copy ho gaya' : 'Order copy karein'}
        </button>

        {placed && (
          <div className="success-box">
            <p className="success-title">
              <Check strokeWidth={2.4} /> Order save ho gaya · {placed.id}
            </p>
            <p className="success-copy">
              WhatsApp khul raha hai. Na khule to neeche se bhej dein.
            </p>
            <div className="success-actions">
              <a className="btn btn-green" href={placed.url} target="_blank" rel="noreferrer">
                <MessageCircle strokeWidth={2} /> WhatsApp kholen
              </a>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={async () => {
                  const ok = await copyText(placed.text);
                  setCopied(ok);
                }}
              >
                {copied ? <Check strokeWidth={2.2} /> : <Copy strokeWidth={2} />}
                {copied ? 'Copy ho gaya' : 'Copy karein'}
              </button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}

function Story() {
  const { shop } = useShop();
  return (
    <section className="story-section">
      <h2 className="section-title">Hamari kahani</h2>
      <p className="story-copy">{shop.about}</p>
      <div className="story-actions">
        <a
          className="btn btn-gold"
          href={safeHref(shop.mapsUrl) || '#contact'}
          target={safeHref(shop.mapsUrl) ? '_blank' : undefined}
          rel="noreferrer"
        >
          <MapPin strokeWidth={2} />
          Shop tak aayein
        </a>
        <a
          className="btn btn-outline"
          href={safeHref(whatsappHref(shop, `Namaste ${shop.name}!`))}
          target="_blank"
          rel="noreferrer"
        >
          <MessageCircle strokeWidth={2} />
          WhatsApp
        </a>
      </div>
    </section>
  );
}

function Footer({ onAdmin }: { onAdmin: () => void }) {
  const { shop } = useShop();
  const instagram = instagramHref(shop.instagram);
  return (
    <footer className="site-footer">
      <div className="footer-brand">
        <CupLogo small />
        <span>{shop.name}</span>
      </div>
      <p className="footer-tagline">{shop.tagline}</p>
      <p className="footer-address">{shop.address}</p>
      <div className="footer-links">
        {instagram && (
          <a href={instagram} target="_blank" rel="noreferrer">
            <Instagram strokeWidth={2} /> Instagram
          </a>
        )}
        <a href={phoneHref(shop.phone)}>
          <Phone strokeWidth={2} /> {shop.phone}
        </a>
        {safeHref(shop.mapsUrl) && (
          <a href={safeHref(shop.mapsUrl)} target="_blank" rel="noreferrer">
            <MapPin strokeWidth={2} /> Maps
          </a>
        )}
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} {shop.name}</span>
        <button type="button" onClick={onAdmin} className="footer-admin">
          <Lock strokeWidth={2.2} /> Admin
        </button>
      </div>
    </footer>
  );
}

export function Site({ onAdmin }: { onAdmin: () => void }) {
  const { menu } = useShop();
  const [cart, setCart] = useState<Record<string, number>>({});
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);
  const [copyToast, setCopyToast] = useState(false);

  const setQty = (id: string, qty: number) => {
    const item = menu.find((entry) => entry.id === id);
    if (!item || !item.available) return;
    setCart((current) => {
      const next = { ...current };
      if (qty <= 0) delete next[id];
      else next[id] = Math.min(99, qty);
      return next;
    });
  };

  const count = cartCount(cart);
  const total = menu.reduce((sum, item) => sum + item.price * (cart[item.id] ?? 0), 0);

  return (
    <div className="site-shell" id="top">
      <Header onAdmin={onAdmin} />
      <main className="site-main">
        <ContactCard />
        <MessageForm />
        <Gallery onOpen={setLightbox} />
        <About />
        <MenuAndOrder
          cart={cart}
          setQty={setQty}
          onCopied={() => {
            setCopyToast(true);
            window.setTimeout(() => setCopyToast(false), 2200);
          }}
        />
        <Story />
      </main>
      <Footer onAdmin={onAdmin} />

      {count > 0 && (
        <div className="cart-bar">
          <span className="cart-bar-info">
            <ShoppingBag strokeWidth={2.2} />
            {count} item{count === 1 ? '' : 's'} · <strong>{formatINR(total)}</strong>
          </span>
          <a className="cart-bar-btn" href="#order">
            Order karein <ArrowRight strokeWidth={2.4} />
          </a>
        </div>
      )}

      {lightbox && <Lightbox item={lightbox} onClose={() => setLightbox(null)} />}

      {copyToast && (
        <div className="toast">
          <Check strokeWidth={2.4} /> Order copy ho gaya
        </div>
      )}

      <div className="desktop-hint" aria-hidden="true">
        <span className="desktop-hint-line" />
        <ExternalLink strokeWidth={1.8} />
      </div>
    </div>
  );
}
