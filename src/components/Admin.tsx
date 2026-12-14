import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ClipboardList,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Images,
  Inbox,
  KeyRound,
  Lock,
  LogOut,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Store,
  Trash2,
  Upload,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { DEFAULT_SHOP } from '../data';
import { useShop } from '../store';
import type { GalleryItem, MenuItem, OrderStatus, ShopDetails } from '../types';
import {
  buildOrderWhatsApp,
  compressImage,
  digitsOnly,
  formatDateTime,
  formatINR,
  isImageDataUrl,
  safeImageSrc,
  uid,
} from '../utils';
import {
  changeAdminPassword,
  createAdminAccount,
  getAdminIdentifier,
  hasAdminAccount,
  isAdminLoggedIn,
  loginAdmin,
  logoutAdmin,
} from '../auth';

type Tab = 'shop' | 'menu' | 'gallery' | 'inbox' | 'password';

const TABS: { id: Tab; label: string; icon: typeof Store }[] = [
  { id: 'shop', label: 'Shop Details', icon: Store },
  { id: 'menu', label: 'Menu & Price', icon: UtensilsCrossed },
  { id: 'gallery', label: 'Photo / Video', icon: Images },
  { id: 'inbox', label: 'Customer Messages', icon: Inbox },
  { id: 'password', label: 'Password', icon: KeyRound },
];

const inputValue = (event: { currentTarget: { value: string } }): string => event.currentTarget.value;

function Field({
  label,
  hint,
  children,
  wide = false,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <label className={wide ? 'field field--wide' : 'field'}>
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

function CupLogo({ small = false }: { small?: boolean }) {
  return (
    <span className={small ? 'cup-logo cup-logo--sm' : 'cup-logo'} aria-hidden="true">
      <ShieldCheck strokeWidth={2.1} />
    </span>
  );
}

function ConfirmButton({
  label,
  confirmLabel = 'Pakka delete?',
  onConfirm,
  className = 'icon-btn icon-btn--danger',
  title,
}: {
  label: ReactNode;
  confirmLabel?: string;
  onConfirm: () => void;
  className?: string;
  title?: string;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(() => setArmed(false), 3200);
    return () => window.clearTimeout(timer);
  }, [armed]);
  return (
    <button
      type="button"
      className={armed ? `${className} confirm-armed` : className}
      title={title}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else {
          setArmed(true);
        }
      }}
    >
      {armed ? confirmLabel : label}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  Auth                                                               */
/* ------------------------------------------------------------------ */

function AuthScreen({
  existing,
  onDone,
  onExit,
}: {
  existing: boolean;
  onDone: () => void;
  onExit: () => void;
}) {
  const [identifier, setIdentifier] = useState(existing ? getAdminIdentifier() ?? '' : '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (!existing && password !== confirm) {
      setError('Dono password match nahi kar rahe.');
      return;
    }
    setBusy(true);
    try {
      if (existing) {
        const ok = await loginAdmin(identifier, password);
        if (!ok) {
          setError('Email ya password galat hai.');
          return;
        }
        onDone();
      } else {
        await createAdminAccount(identifier, password);
        onDone();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Kuch galat ho gaya.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-screen">
      <button type="button" className="auth-back" onClick={onExit}>
        <ArrowLeft strokeWidth={2.2} /> Website dekhein
      </button>
      <div className="auth-card">
        <div className="auth-head">
          <CupLogo />
          <div>
            <p className="auth-kicker">Chandi Ki Chai</p>
            <h1>Admin Panel</h1>
          </div>
        </div>
        <p className="auth-copy">
          {existing
            ? 'Apne owner account se login karein. Yahan se shop details, menu, photos aur messages manage hote hain.'
            : 'Pehli baar? Apna owner account banayein. Koi default password nahi hai — sirf aap is device par admin hain.'}
        </p>

        <form onSubmit={submit} noValidate>
          <Field label="Email ya username">
            <input
              className="input"
              value={identifier}
              onChange={(event) => setIdentifier(inputValue(event))}
              placeholder="owner@chandikichai.in"
              autoComplete="username"
              required
            />
          </Field>
          <Field label="Password" hint={existing ? undefined : 'Kam se kam 6 characters.'}>
            <span className="input-wrap">
              <input
                className="input"
                type={show ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(inputValue(event))}
                placeholder="Apna password"
                autoComplete={existing ? 'current-password' : 'new-password'}
                required
              />
              <button
                type="button"
                className="input-eye"
                onClick={() => setShow((value) => !value)}
                aria-label={show ? 'Password chhupayein' : 'Password dikhayein'}
              >
                {show ? <EyeOff strokeWidth={2} /> : <Eye strokeWidth={2} />}
              </button>
            </span>
          </Field>
          {!existing && (
            <Field label="Password dobara">
              <input
                className="input"
                type={show ? 'text' : 'password'}
                value={confirm}
                onChange={(event) => setConfirm(inputValue(event))}
                placeholder="Wahi password dobara"
                autoComplete="new-password"
                required
              />
            </Field>
          )}
          {error && (
            <p className="form-error">
              <AlertTriangle strokeWidth={2} /> {error}
            </p>
          )}
          <button className="btn btn-gold btn-block" type="submit" disabled={busy}>
            {busy ? 'Ruk jaiye…' : existing ? 'Login karein' : 'Account banayein'}
            {existing ? <Lock strokeWidth={2.2} /> : <ShieldCheck strokeWidth={2.2} />}
          </button>
        </form>
        <p className="auth-foot">
          Password sirf is browser me salted hash ke roop me save hota hai.
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Shop details                                                       */
/* ------------------------------------------------------------------ */

function ShopDetailsTab({ notify }: { notify: (message: string) => void }) {
  const { shop, saveShop, resetShop } = useShop();
  const [draft, setDraft] = useState<ShopDetails>(shop);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => setDraft(shop), [shop]);

  const update = <K extends keyof ShopDetails>(key: K, value: ShopDetails[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const setDay = (day: string, value: string) =>
    setDraft((current) => ({
      ...current,
      hours: current.hours.map((row) => (row.day === day ? { ...row, value } : row)),
    }));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    saveShop(draft);
    notify('Shop details save ho gayi — website par turant dikh rahi hai.');
  };

  return (
    <form onSubmit={submit} className="admin-tab">
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>Shop ki details</h2>
          <p>Yahan jo likhoge, website par turant dikhega.</p>
        </div>
        <div className="field-grid">
          <Field label="Shop ka naam *">
            <input
              className="input"
              value={draft.name}
              onChange={(event) => update('name', inputValue(event))}
              required
            />
          </Field>
          <Field label="Tagline (naam ke neeche wali line)">
            <input
              className="input"
              value={draft.tagline}
              onChange={(event) => update('tagline', inputValue(event))}
              placeholder="Ek cup chai, full sukoon."
            />
          </Field>
          <Field label="Pura address" wide>
            <textarea
              className="input input--area"
              value={draft.address}
              onChange={(event) => update('address', inputValue(event))}
              rows={2}
              required
            />
          </Field>
          <Field label="Phone number">
            <input
              className="input"
              value={draft.phone}
              onChange={(event) => update('phone', inputValue(event))}
              inputMode="tel"
              placeholder="98XXXXXXXX"
            />
          </Field>
          <Field
            label="WhatsApp number (order isi par aayega)"
            hint="Khali chhoda to phone number hi WhatsApp mana jayega."
          >
            <input
              className="input"
              value={draft.whatsapp}
              onChange={(event) => update('whatsapp', inputValue(event))}
              inputMode="tel"
              placeholder="98XXXXXXXX"
            />
          </Field>
          <Field label="Email">
            <input
              className="input"
              type="email"
              value={draft.email}
              onChange={(event) => update('email', inputValue(event))}
              placeholder="shop@example.com"
            />
          </Field>
          <Field label="Instagram (username ya link)">
            <input
              className="input"
              value={draft.instagram}
              onChange={(event) => update('instagram', inputValue(event))}
              placeholder="@chandikichai"
            />
          </Field>
          <Field label="Google Maps / listing link" wide>
            <input
              className="input"
              type="url"
              value={draft.mapsUrl}
              onChange={(event) => update('mapsUrl', inputValue(event))}
              placeholder="https://share.google/…"
            />
          </Field>
          <Field label="Google rating">
            <input
              className="input"
              value={draft.rating}
              onChange={(event) => update('rating', inputValue(event))}
              placeholder="4.8"
              inputMode="decimal"
            />
          </Field>
          <Field label="Google reviews ki sankhya">
            <input
              className="input"
              value={draft.reviews}
              onChange={(event) => update('reviews', inputValue(event))}
              placeholder="35"
              inputMode="numeric"
            />
          </Field>
          <Field label="Founder / owner ka naam">
            <input
              className="input"
              value={draft.founder}
              onChange={(event) => update('founder', inputValue(event))}
              placeholder="Samar Roy"
            />
          </Field>
          <Field label="About — shop ki kahani" wide>
            <textarea
              className="input input--area"
              value={draft.about}
              onChange={(event) => update('about', inputValue(event))}
              rows={5}
            />
          </Field>
          <Field label="Menu ke upar wali note" wide hint="Menu asli ho jaye to ye note hata dein ya badal dein.">
            <textarea
              className="input input--area"
              value={draft.menuNote}
              onChange={(event) => update('menuNote', inputValue(event))}
              rows={2}
            />
          </Field>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-card-head">
          <h2 className="with-icon">
            <Clock strokeWidth={2.2} /> Khulne ka time (har din)
          </h2>
          <p>Jaise “Open 24 hours” ya “7:00 AM – 11:00 PM”.</p>
        </div>
        <div className="hours-edit">
          {draft.hours.map((row) => (
            <label key={row.day} className="hours-edit-row">
              <span>{row.day}</span>
              <input
                className="input"
                value={row.value}
                onChange={(event) => setDay(row.day, inputValue(event))}
                placeholder="Open 24 hours"
              />
            </label>
          ))}
        </div>
      </div>

      <div className="admin-actions">
        <button className="btn btn-gold" type="submit">
          <Save strokeWidth={2.2} /> Save karein
        </button>
        {confirmReset ? (
          <span className="confirm-inline">
            <span>Sab default par le jayein?</span>
            <button
              type="button"
              className="link-danger"
              onClick={() => {
                resetShop();
                setDraft({ ...DEFAULT_SHOP, hours: DEFAULT_SHOP.hours.map((row) => ({ ...row })) });
                setConfirmReset(false);
                notify('Shop details default par reset ho gayi.');
              }}
            >
              Haan, reset
            </button>
            <button type="button" className="link-muted" onClick={() => setConfirmReset(false)}>
              Nahi
            </button>
          </span>
        ) : (
          <button type="button" className="btn btn-ghost" onClick={() => setConfirmReset(true)}>
            <RotateCcw strokeWidth={2.2} /> Default wapas
          </button>
        )}
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/*  Menu & price                                                       */
/* ------------------------------------------------------------------ */

interface MenuDraft {
  id: string;
  name: string;
  category: string;
  price: string;
  description: string;
  available: boolean;
}

const emptyMenuDraft = (): MenuDraft => ({
  id: uid('item'),
  name: '',
  category: 'Chai',
  price: '',
  description: '',
  available: true,
});

function MenuEditor({
  draft,
  isNew,
  onSave,
  onCancel,
  onDelete,
}: {
  draft: MenuDraft;
  isNew: boolean;
  onSave: (draft: MenuDraft) => void;
  onCancel: () => void;
  onDelete?: () => void;
}) {
  const [form, setForm] = useState<MenuDraft>(draft);
  const [error, setError] = useState('');
  const update = (patch: Partial<MenuDraft>) => setForm((current) => ({ ...current, ...patch }));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setError('Item ka naam likhein.');
      return;
    }
    if (!form.price || Number(form.price) < 0) {
      setError('Sahi price likhein.');
      return;
    }
    setError('');
    onSave(form);
  };

  return (
    <form onSubmit={submit} className="admin-card editor-card">
      <div className="admin-card-head admin-card-head--row">
        <div>
          <h2>{isNew ? 'Naya item' : 'Item badlein'}</h2>
          <p>{isNew ? 'Menu mein naya item jodein.' : form.name}</p>
        </div>
        <button type="button" className="icon-btn" onClick={onCancel} aria-label="Band karein">
          <X strokeWidth={2.2} />
        </button>
      </div>
      <div className="field-grid">
        <Field label="Item ka naam *" wide>
          <input
            className="input"
            value={form.name}
            onChange={(event) => update({ name: inputValue(event) })}
            placeholder="Masala Chai"
          />
        </Field>
        <Field label="Category">
          <input
            className="input"
            value={form.category}
            onChange={(event) => update({ category: inputValue(event) })}
            list="menu-categories"
            placeholder="Chai"
          />
          <datalist id="menu-categories">
            {['Chai', 'Snacks', 'Thanda', 'Special'].map((category) => (
              <option key={category} value={category} />
            ))}
          </datalist>
        </Field>
        <Field label="Price (₹)">
          <input
            className="input"
            type="number"
            min={0}
            step={1}
            value={form.price}
            onChange={(event) => update({ price: inputValue(event) })}
            placeholder="25"
          />
        </Field>
        <Field label="Description" wide>
          <textarea
            className="input input--area"
            value={form.description}
            onChange={(event) => update({ description: inputValue(event) })}
            rows={2}
            placeholder="Adrak, elaichi aur garam masala…"
          />
        </Field>
      </div>
      <label className="check-row">
        <input
          type="checkbox"
          checked={form.available}
          onChange={(event) => update({ available: event.currentTarget.checked })}
        />
        <span>
          <strong>Aaj available hai</strong>
          <small>Off karne par menu par “Aaj nahi” dikhega.</small>
        </span>
      </label>
      {error && <p className="form-error">{error}</p>}
      <div className="admin-actions">
        <button className="btn btn-gold" type="submit">
          <Save strokeWidth={2.2} /> {isNew ? 'Item jodein' : 'Save karein'}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Cancel
        </button>
        {!isNew && onDelete && (
          <ConfirmButton
            label={
              <>
                <Trash2 strokeWidth={2.2} /> Delete
              </>
            }
            className="btn btn-ghost btn-danger"
            onConfirm={onDelete}
          />
        )}
      </div>
    </form>
  );
}

function MenuTab({ notify }: { notify: (message: string) => void }) {
  const { menu, addMenuItem, updateMenuItem, deleteMenuItem } = useShop();
  const [draft, setDraft] = useState<MenuDraft | null>(null);
  const [isNew, setIsNew] = useState(false);

  const categories = useMemo(() => {
    const list: string[] = [];
    menu.forEach((item) => {
      if (!list.includes(item.category)) list.push(item.category);
    });
    return list;
  }, [menu]);

  const save = (form: MenuDraft) => {
    const item: MenuItem = {
      id: form.id,
      name: form.name.trim(),
      category: form.category.trim() || 'Chai',
      price: Math.max(0, Math.round(Number(form.price) || 0)),
      description: form.description.trim(),
      available: form.available,
    };
    if (isNew) {
      addMenuItem(item);
      notify(`${item.name} menu mein jud gaya.`);
    } else {
      updateMenuItem(item.id, item);
      notify(`${item.name} save ho gaya.`);
    }
    setDraft(null);
  };

  return (
    <div className="admin-tab">
      <div className="admin-card">
        <div className="admin-card-head admin-card-head--row">
          <div>
            <h2>Menu &amp; price</h2>
            <p>
              {menu.length} items · {categories.length} categories · Menu par turant update hoga.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-gold btn-small"
            onClick={() => {
              setDraft(emptyMenuDraft());
              setIsNew(true);
            }}
          >
            <Plus strokeWidth={2.4} /> Naya item
          </button>
        </div>

        {draft && isNew && (
          <MenuEditor draft={draft} isNew onSave={save} onCancel={() => setDraft(null)} />
        )}

        {categories.length === 0 && <div className="empty-card">Menu khali hai.</div>}

        {categories.map((category) => (
          <div key={category} className="admin-menu-group">
            <h3 className="admin-menu-category">{category}</h3>
            {menu
              .filter((item) => item.category === category)
              .map((item) =>
                draft && !isNew && draft.id === item.id ? (
                  <MenuEditor
                    key={item.id}
                    draft={draft}
                    isNew={false}
                    onSave={save}
                    onCancel={() => setDraft(null)}
                    onDelete={() => {
                      deleteMenuItem(item.id);
                      setDraft(null);
                      notify(`${item.name} menu se hat gaya.`);
                    }}
                  />
                ) : (
                  <div key={item.id} className="admin-item-row">
                    <div className="admin-item-main">
                      <div className="admin-item-title">
                        <strong>{item.name}</strong>
                        <span className="price-tag">{formatINR(item.price)}</span>
                        <span className={item.available ? 'status-pill status-pill--on' : 'status-pill status-pill--off'}>
                          {item.available ? 'Available' : 'Aaj nahi'}
                        </span>
                      </div>
                      {item.description && <p>{item.description}</p>}
                    </div>
                    <div className="admin-item-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        title={item.available ? 'Aaj nahi karein' : 'Available karein'}
                        onClick={() => updateMenuItem(item.id, { available: !item.available })}
                      >
                        {item.available ? <EyeOff strokeWidth={2} /> : <Eye strokeWidth={2} />}
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        title="Badlein"
                        onClick={() => {
                          setDraft({
                            id: item.id,
                            name: item.name,
                            category: item.category,
                            price: String(item.price),
                            description: item.description,
                            available: item.available,
                          });
                          setIsNew(false);
                        }}
                      >
                        <Pencil strokeWidth={2} />
                      </button>
                      <ConfirmButton
                        label={<Trash2 strokeWidth={2} />}
                        confirmLabel="Pakka?"
                        title="Delete"
                        onConfirm={() => {
                          deleteMenuItem(item.id);
                          notify(`${item.name} menu se hat gaya.`);
                        }}
                      />
                    </div>
                  </div>
                ),
              )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Photo / video                                                      */
/* ------------------------------------------------------------------ */

interface GalleryDraft {
  id: string;
  kind: 'photo' | 'video';
  src: string;
  caption: string;
  href: string;
}

const emptyGalleryDraft = (): GalleryDraft => ({
  id: uid('media'),
  kind: 'photo',
  src: '',
  caption: '',
  href: '',
});

function GalleryTab({ notify }: { notify: (message: string) => void }) {
  const { gallery, addGalleryItem, updateGalleryItem, deleteGalleryItem } = useShop();
  const [draft, setDraft] = useState<GalleryDraft | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const startNew = () => {
    setDraft(emptyGalleryDraft());
    setIsNew(true);
    setError('');
  };

  const upload = async (file: File | undefined) => {
    if (!file || !draft) return;
    setBusy(true);
    setError('');
    try {
      const src = await compressImage(file);
      setDraft((current) => (current ? { ...current, src } : current));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Image upload nahi hui.');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft) return;
    if (!draft.src.trim()) {
      setError('Photo chunein ya image link paste karein.');
      return;
    }
    if (!draft.caption.trim()) {
      setError('Photo ko ek caption dein.');
      return;
    }
    const item: GalleryItem = {
      id: draft.id,
      kind: draft.kind,
      src: draft.src.trim(),
      caption: draft.caption.trim(),
      href: draft.href.trim(),
    };
    if (isNew) {
      addGalleryItem(item);
      notify('Gallery mein nayi photo jud gayi.');
    } else {
      updateGalleryItem(item.id, item);
      notify('Photo save ho gayi.');
    }
    setDraft(null);
    setError('');
  };

  const edit = (item: GalleryItem) => {
    setDraft({ ...item });
    setIsNew(false);
    setError('');
  };

  return (
    <div className="admin-tab">
      <div className="admin-card">
        <div className="admin-card-head admin-card-head--row">
          <div>
            <h2>Photo / Video</h2>
            <p>Gallery ki photos yahan se jodein. Photo upload karein ya image link paste karein.</p>
          </div>
          <button type="button" className="btn btn-gold btn-small" onClick={startNew}>
            <Plus strokeWidth={2.4} /> Nayi photo
          </button>
        </div>

        {draft && (
          <form onSubmit={save} className="editor-card">
            <div className="admin-card-head admin-card-head--row">
              <h3>{isNew ? 'Nayi photo / video' : 'Photo badlein'}</h3>
              <button type="button" className="icon-btn" onClick={() => setDraft(null)} aria-label="Band karein">
                <X strokeWidth={2.2} />
              </button>
            </div>

            <div className="upload-row">
              <div className="upload-preview">
                {safeImageSrc(draft.src) ? (
                  <img src={safeImageSrc(draft.src)} alt="Preview" />
                ) : (
                  <span>
                    <Images strokeWidth={1.6} />
                    Preview
                  </span>
                )}
              </div>
              <div className="upload-actions">
                <button
                  type="button"
                  className="btn btn-outline btn-small"
                  onClick={() => fileRef.current?.click()}
                  disabled={busy}
                >
                  <Upload strokeWidth={2.2} /> {busy ? 'Upload ho rahi…' : 'Photo upload karein'}
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(event) => void upload(event.currentTarget.files?.[0])}
                />
                <p className="field-hint">Badi photo apne aap compress ho jati hai.</p>
              </div>
            </div>

            <Field label="Ya image / video thumbnail ka link">
              <input
                className="input"
                value={isImageDataUrl(draft.src) ? '' : draft.src}
                onChange={(event) => setDraft({ ...draft, src: inputValue(event) })}
                placeholder="https://… ya assets/shop-night.svg"
              />
            </Field>
            {isImageDataUrl(draft.src) && (
              <p className="upload-note">
                <Check strokeWidth={2.4} /> Upload hui photo is device mein save hogi.
              </p>
            )}
            <div className="field-grid">
              <Field label="Caption *">
                <input
                  className="input"
                  value={draft.caption}
                  onChange={(event) => setDraft({ ...draft, caption: inputValue(event) })}
                  placeholder="Shop par chai ki baithak"
                />
              </Field>
              <Field label="Type">
                <select
                  className="input"
                  value={draft.kind}
                  onChange={(event) =>
                    setDraft({ ...draft, kind: event.currentTarget.value === 'video' ? 'video' : 'photo' })
                  }
                >
                  <option value="photo">Photo</option>
                  <option value="video">Video</option>
                </select>
              </Field>
              <Field label="Video / photo ka link (optional)" wide hint="Video par tap karne se ye link khulega.">
                <input
                  className="input"
                  value={draft.href}
                  onChange={(event) => setDraft({ ...draft, href: inputValue(event) })}
                  placeholder="https://share.google/…"
                />
              </Field>
            </div>
            {error && <p className="form-error">{error}</p>}
            <div className="admin-actions">
              <button type="submit" className="btn btn-gold">
                <Save strokeWidth={2.2} /> Save karein
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setDraft(null)}>
                Cancel
              </button>
            </div>
          </form>
        )}

        {gallery.length === 0 ? (
          <div className="empty-card">Gallery khali hai — pehli photo jodein.</div>
        ) : (
          <div className="admin-gallery-grid">
            {gallery.map((item) => (
              <article key={item.id} className="admin-gallery-card">
                <div className="admin-gallery-media">
                  {safeImageSrc(item.src) ? (
                    <img src={safeImageSrc(item.src)} alt={item.caption} />
                  ) : (
                    <span>
                      <Images strokeWidth={1.6} />
                    </span>
                  )}
                  <span className="admin-gallery-kind">{item.kind === 'video' ? 'Video' : 'Photo'}</span>
                </div>
                <p>{item.caption}</p>
                <div className="admin-item-actions">
                  <button type="button" className="icon-btn" onClick={() => edit(item)} title="Badlein">
                    <Pencil strokeWidth={2} />
                  </button>
                  <ConfirmButton
                    label={<Trash2 strokeWidth={2} />}
                    confirmLabel="Pakka?"
                    title="Delete"
                    onConfirm={() => {
                      deleteGalleryItem(item.id);
                      notify('Photo gallery se hat gayi.');
                    }}
                  />
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Messages & orders                                                  */
/* ------------------------------------------------------------------ */

const replyTo = (phone: string, text: string): string => {
  const digits = digitsOnly(phone);
  if (!digits) return '';
  const full = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
};

function MessagesTab({ notify }: { notify: (message: string) => void }) {
  const {
    shop,
    messages,
    orders,
    markMessageRead,
    deleteMessage,
    updateOrderStatus,
    deleteOrder,
    clearOrders,
  } = useShop();
  const unread = messages.filter((message) => !message.read).length;

  return (
    <div className="admin-tab">
      <div className="admin-card">
        <div className="admin-card-head">
          <h2 className="with-icon">
            <MessageCircle strokeWidth={2.2} /> Contact messages
            {unread > 0 && <span className="count-badge">{unread} naye</span>}
          </h2>
          <p>Website ke “Message bhejein” form se aaye messages.</p>
        </div>
        {messages.length === 0 ? (
          <div className="empty-card">Abhi koi message nahi aaya.</div>
        ) : (
          <div className="message-list">
            {messages.map((message) => {
              const reply = replyTo(
                message.phone,
                `Namaste ${message.name}! ${shop.name} ki taraf se jawab: `,
              );
              return (
                <article key={message.id} className={message.read ? 'admin-msg' : 'admin-msg admin-msg--new'}>
                  <div className="admin-msg-head">
                    <strong>{message.name}</strong>
                    {message.phone && (
                      <a href={`tel:${message.phone}`} className="msg-phone">
                        <Phone strokeWidth={2} /> {message.phone}
                      </a>
                    )}
                    <span className="msg-date">{formatDateTime(message.createdAt)}</span>
                  </div>
                  <p className="admin-msg-text">{message.message}</p>
                  <div className="admin-item-actions">
                    <button
                      type="button"
                      className={message.read ? 'chip-btn' : 'chip-btn chip-btn--gold'}
                      onClick={() => markMessageRead(message.id, !message.read)}
                    >
                      {message.read ? 'Read' : 'Naya'}
                    </button>
                    {reply && (
                      <a className="icon-btn" href={reply} target="_blank" rel="noreferrer" title="WhatsApp par jawab">
                        <MessageCircle strokeWidth={2} />
                      </a>
                    )}
                    <ConfirmButton
                      label={<Trash2 strokeWidth={2} />}
                      confirmLabel="Pakka?"
                      title="Delete"
                      onConfirm={() => {
                        deleteMessage(message.id);
                        notify('Message delete ho gaya.');
                      }}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <div className="admin-card">
        <div className="admin-card-head admin-card-head--row">
          <div>
            <h2 className="with-icon">
              <ClipboardList strokeWidth={2.2} /> WhatsApp orders
            </h2>
            <p>{orders.length} orders · yahan se order ka status badal sakte hain.</p>
          </div>
          {orders.length > 0 && (
            <ConfirmButton
              label="Sab clear"
              confirmLabel="Pakka clear?"
              className="btn btn-ghost btn-small btn-danger"
              onConfirm={() => {
                clearOrders();
                notify('Saare orders clear ho gaye.');
              }}
            />
          )}
        </div>
        {orders.length === 0 ? (
          <div className="empty-card">Abhi koi order nahi aaya.</div>
        ) : (
          <div className="message-list">
            {orders.map((order) => {
              const reply = replyTo(order.phone, buildOrderWhatsApp(shop, order));
              return (
                <article key={order.id} className="admin-order">
                  <div className="admin-msg-head">
                    <strong>{order.customer}</strong>
                    <span className="order-id">{order.id}</span>
                    <span className="msg-date">{formatDateTime(order.createdAt)}</span>
                    <select
                      className="input input--mini"
                      value={order.status}
                      onChange={(event) => {
                        updateOrderStatus(order.id, event.currentTarget.value as OrderStatus);
                        notify(`${order.id} ka status update ho gaya.`);
                      }}
                    >
                      <option value="Naya">Naya</option>
                      <option value="Confirm">Confirm</option>
                      <option value="Done">Done</option>
                    </select>
                  </div>
                  <ul className="admin-order-lines">
                    {order.items.map((line) => (
                      <li key={`${order.id}-${line.id}`}>
                        <span>
                          {line.name} × {line.qty}
                        </span>
                        <span>{formatINR(line.price * line.qty)}</span>
                      </li>
                    ))}
                    <li className="admin-order-total">
                      <span>Total</span>
                      <span>{formatINR(order.total)}</span>
                    </li>
                  </ul>
                  {order.note && <p className="admin-msg-text">Note: {order.note}</p>}
                  <div className="admin-item-actions">
                    {order.phone && (
                      <a className="icon-btn" href={`tel:${order.phone}`} title="Call">
                        <Phone strokeWidth={2} />
                      </a>
                    )}
                    {reply && (
                      <a className="icon-btn" href={reply} target="_blank" rel="noreferrer" title="WhatsApp">
                        <Copy strokeWidth={2} />
                      </a>
                    )}
                    <ConfirmButton
                      label={<Trash2 strokeWidth={2} />}
                      confirmLabel="Pakka?"
                      title="Delete"
                      onConfirm={() => {
                        deleteOrder(order.id);
                        notify(`${order.id} delete ho gaya.`);
                      }}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Password                                                           */
/* ------------------------------------------------------------------ */

function PasswordTab({ notify }: { notify: (message: string) => void }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setDone(false);
    if (next !== confirm) {
      setError('Naye dono password match nahi kar rahe.');
      return;
    }
    setBusy(true);
    try {
      await changeAdminPassword(current, next);
      setDone(true);
      setCurrent('');
      setNext('');
      setConfirm('');
      notify('Password badal gaya.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Password nahi badla.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-tab">
      <form className="admin-card" onSubmit={submit}>
        <div className="admin-card-head">
          <h2 className="with-icon">
            <KeyRound strokeWidth={2.2} /> Password badlein
          </h2>
          <p>Naya password kam se kam 6 characters ka rakhein.</p>
        </div>
        <div className="field-grid">
          <Field label="Purana password" wide>
            <span className="input-wrap">
              <input
                className="input"
                type={show ? 'text' : 'password'}
                value={current}
                onChange={(event) => setCurrent(inputValue(event))}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="input-eye"
                onClick={() => setShow((value) => !value)}
                aria-label={show ? 'Password chhupayein' : 'Password dikhayein'}
              >
                {show ? <EyeOff strokeWidth={2} /> : <Eye strokeWidth={2} />}
              </button>
            </span>
          </Field>
          <Field label="Naya password">
            <input
              className="input"
              type={show ? 'text' : 'password'}
              value={next}
              onChange={(event) => setNext(inputValue(event))}
              autoComplete="new-password"
              required
            />
          </Field>
          <Field label="Naya password dobara">
            <input
              className="input"
              type={show ? 'text' : 'password'}
              value={confirm}
              onChange={(event) => setConfirm(inputValue(event))}
              autoComplete="new-password"
              required
            />
          </Field>
        </div>
        {error && <p className="form-error">{error}</p>}
        {done && (
          <p className="form-success">
            <Check strokeWidth={2.4} /> Password badal gaya. Agli baar naya password use karein.
          </p>
        )}
        <div className="admin-actions">
          <button className="btn btn-gold" type="submit" disabled={busy}>
            {busy ? 'Save ho raha…' : 'Password save karein'}
            <KeyRound strokeWidth={2.2} />
          </button>
        </div>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Admin shell                                                        */
/* ------------------------------------------------------------------ */

export function AdminApp({ onExit }: { onExit: () => void }) {
  const [hasAccount, setHasAccount] = useState(hasAdminAccount);
  const [authed, setAuthed] = useState(isAdminLoggedIn);
  const [tab, setTab] = useState<Tab>('shop');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const notify = (message: string) => setToast(message);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [tab, authed]);

  if (!authed) {
    return (
      <AuthScreen
        existing={hasAccount}
        onDone={() => {
          setHasAccount(true);
          setAuthed(true);
          setTab('shop');
        }}
        onExit={onExit}
      />
    );
  }

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div className="admin-brand">
          <span className="admin-gear">
            <Settings strokeWidth={2.1} />
          </span>
          <div>
            <h1>Admin Panel</h1>
            <p>{getAdminIdentifier() ?? 'Owner'}</p>
          </div>
        </div>
        <div className="admin-header-actions">
          <button type="button" className="btn btn-outline btn-small" onClick={onExit}>
            <ArrowLeft strokeWidth={2.2} /> Website dekhein
          </button>
          <button
            type="button"
            className="btn btn-salmon btn-small"
            onClick={() => {
              logoutAdmin();
              setAuthed(false);
            }}
          >
            <LogOut strokeWidth={2.2} /> Logout
          </button>
        </div>
      </header>

      <main className="admin-main">
        <div className="admin-banner">
          Yahan jo bhi save karoge, website par turant dikhega — address, number, email, timing,
          menu price aur photos sab yahan se badlo.
        </div>

        <nav className="admin-tabs" aria-label="Admin sections">
          {TABS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={tab === item.id ? 'admin-tab-pill admin-tab-pill--active' : 'admin-tab-pill'}
                onClick={() => setTab(item.id)}
              >
                <Icon strokeWidth={2.1} />
                {item.label}
              </button>
            );
          })}
        </nav>

        {tab === 'shop' && <ShopDetailsTab notify={notify} />}
        {tab === 'menu' && <MenuTab notify={notify} />}
        {tab === 'gallery' && <GalleryTab notify={notify} />}
        {tab === 'inbox' && <MessagesTab notify={notify} />}
        {tab === 'password' && <PasswordTab notify={notify} />}
      </main>

      {toast && (
        <div className="toast toast--admin" role="status">
          <Check strokeWidth={2.4} /> {toast}
        </div>
      )}
    </div>
  );
}
