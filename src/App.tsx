import { useEffect, useState } from 'react';
import { ShopProvider, useShop } from './store';
import { Site } from './components/Site';
import { AdminApp } from './components/Admin';

function useHashRoute(): string {
  const [hash, setHash] = useState(() =>
    typeof window === 'undefined' ? '' : window.location.hash.replace(/^#/, ''),
  );
  useEffect(() => {
    const onChange = () => setHash(window.location.hash.replace(/^#/, ''));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return hash;
}

function Shell() {
  const { shop } = useShop();
  const route = useHashRoute();
  const isAdmin = route === 'admin';

  useEffect(() => {
    document.title = isAdmin
      ? `Admin Panel · ${shop.name}`
      : `${shop.name} — ${shop.tagline}`;
  }, [isAdmin, shop.name, shop.tagline]);

  useEffect(() => {
    if (!isAdmin) window.scrollTo({ top: 0, behavior: 'auto' });
  }, [isAdmin]);

  const openAdmin = () => {
    window.location.hash = 'admin';
  };

  const exitAdmin = () => {
    window.location.hash = '';
  };

  return isAdmin ? <AdminApp onExit={exitAdmin} /> : <Site onAdmin={openAdmin} />;
}

export default function App() {
  return (
    <ShopProvider>
      <Shell />
    </ShopProvider>
  );
}
