# Chandi Ki Chai — Shop Website + Admin Panel

Mobile-first, dark-green + gold Hinglish website for **Chandi Ki Chai, Majra, Dehradun**.
Screenshots wale style mein banaya gaya: sticky header, gold cup logo, contact card,
message form, gallery, founder + Google rating, per-day timings, menu with quantity
steppers, WhatsApp ordering aur poora owner-editable admin panel.

## Chalayein

```bash
pnpm install
pnpm dev          # local dev server
pnpm build        # production build -> dist/
pnpm preview      # built site preview
pnpm typecheck    # TypeScript check
pnpm check:ui     # headless happy-dom functional test
```

`dist/index.html` ko directly browser mein bhi khol sakte hain (assets relative hain).

## Website order

1. Sticky header — cup logo, shop name, gold **Admin** pill
2. **Shop ki details** — address, phone, WhatsApp, email, Instagram, Maps button
3. **Message bhejein** — naam, phone, message → saved + WhatsApp
4. **Gallery** — 2-column photo grid + video tile with play overlay
5. **Contact karein** — founder, Google rating, shop photo, per-day hours
6. **Menu** — Chai & Snacks, price, `− 0 +` steppers, editable note
7. **Order karein** — name, phone, note, WhatsApp order + copy fallback
8. **Hamari kahani** + footer

## Admin panel

Website ke **Admin** button se `#admin` khulta hai.

- Pehli baar: apna email/username aur password set karein. **Koi default password nahi hai.**
- Password browser mein salted SHA-256 hash ke roop mein rehta hai (plain text kabhi save nahi hota).
- Session 12 ghante ke liye sessionStorage mein rehti hai.

Tabs:

| Tab | Kya kar sakte hain |
| --- | --- |
| Shop Details | Naam, tagline, address, phone, WhatsApp, email, Instagram, Maps, rating, reviews, founder, about, menu note, har din ki timing |
| Menu & Price | Item add / edit / delete, price, description, category, available on/off |
| Photo / Video | Photo upload (auto-compress) ya image URL, caption, photo/video type, link |
| Customer Messages | Contact form messages, read/unread, WhatsApp reply, delete + WhatsApp orders with status (Naya / Confirm / Done) |
| Password | Purana password verify karke naya set karein |

Jo bhi save hota hai, website par turant dikhta hai (same browser, localStorage).

## Data storage

| Key | Content |
| --- | --- |
| `ckc-shop-v1` | Shop details + hours |
| `ckc-shop-menu-v1` | Menu items |
| `ckc-shop-gallery-v1` | Gallery items |
| `ckc-shop-messages-v1` | Customer messages |
| `ckc-shop-orders-v1` | WhatsApp orders |
| `ckc-shop-admin-account-v1` | Salted password hash |
| `ckc-shop-admin-session-v1` | Login session (sessionStorage) |

Ye data **isi browser/device** mein rehta hai. Doosre phone ya computer par apne aap nahi
jayega — uske liye ek backend/database chahiye hoga.

## Defaults (screenshots se)

- Phone / WhatsApp: `8077435448`
- Address: `72Q3+PG9, Majra, Dehradun, Uttarakhand 248171`
- Maps: `https://share.google/fYT0mbFSmgtTnwItc`
- Rating: `4.8` · 35 reviews
- Founder: `Samar Roy`
- Hours: har din `Open 24 hours`
- Email khaali → site par “Jald update hoga”

Gallery photos asli shop ki nahi hain (screenshots ke images available nahi the), isliye
theme-matched SVG illustrations lagaye gaye hain. Admin → Photo / Video se asli photos
upload kar dein.

## Structure

```
index.html
public/assets/          # SVG gallery illustrations
src/
  App.tsx               # hash routing (#admin)
  auth.ts               # salted SHA-256 owner auth
  data.ts               # defaults
  store.tsx             # localStorage state + live updates
  utils.ts              # WhatsApp text, INR, hours, image compression
  components/Site.tsx   # storefront
  components/Admin.tsx  # 5-tab admin panel
  styles.css
scripts/                # headless functional test
```

## Deploy

Static build hai — `dist/` ko Netlify, Vercel, Cloudflare Pages, GitHub Pages ya kisi bhi
static host par daal dein. `vite.config.ts` mein `base: './'` hai, isliye subfolder par bhi
chalega.

## Note

Client-side password admin ko casual access se bachata hai, server-grade security nahi hai.
Agar multiple devices se same data chahiye ya real security chahiye, to backend + database
(aur server-side auth) add karna hoga.
