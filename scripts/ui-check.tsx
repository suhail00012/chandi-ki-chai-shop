/**
 * Headless functional check for the Chandi Ki Chai storefront + admin panel.
 * Runs the real React app against happy-dom and exercises the owner flows.
 *
 * Build with esbuild (see scripts/run-ui-check.sh) and run with node.
 */
import { Window } from 'happy-dom';

const window = new Window({
  url: 'http://localhost:4173/',
  width: 420,
  height: 900,
});
const { document } = window;

type AnyRecord = Record<string, unknown>;

const define = (name: string, value: unknown): void => {
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
};

define('window', window);
define('document', document);
define('navigator', window.navigator);
define('localStorage', window.localStorage);
define('sessionStorage', window.sessionStorage);
define('HTMLElement', window.HTMLElement);
define('HTMLInputElement', window.HTMLInputElement);
define('HTMLTextAreaElement', window.HTMLTextAreaElement);
define('HTMLSelectElement', window.HTMLSelectElement);
define('HTMLButtonElement', window.HTMLButtonElement);
define('Element', window.Element);
define('Node', window.Node);
define('Event', window.Event);
define('MouseEvent', window.MouseEvent);
define('KeyboardEvent', window.KeyboardEvent);
define('getComputedStyle', window.getComputedStyle.bind(window));
define('requestAnimationFrame', (callback: (time: number) => void) =>
  window.setTimeout(() => callback(Date.now()), 0));
define('cancelAnimationFrame', (id: number) => window.clearTimeout(id));
define('IS_REACT_ACT_ENVIRONMENT', true);

(window as unknown as AnyRecord).scrollTo = () => undefined;
(window as unknown as AnyRecord).matchMedia = () => ({
  matches: false,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
  addListener: () => undefined,
  removeListener: () => undefined,
});

const openedUrls: string[] = [];
(window as unknown as AnyRecord).open = (url: string) => {
  openedUrls.push(url);
  return null;
};

const failures: string[] = [];
const consoleErrors: string[] = [];
const originalError = console.error;
console.error = (...args: unknown[]) => {
  const line = args.map(String).join(' ');
  if (line.includes('not wrapped in act')) return;
  consoleErrors.push(line);
  originalError(...args);
};
window.addEventListener('error', (event) => {
  consoleErrors.push(`window error: ${(event as unknown as { message?: string }).message ?? ''}`);
});

const check = (condition: boolean, label: string): void => {
  if (condition) {
    console.log(`  ok  ${label}`);
  } else {
    failures.push(label);
    console.log(`FAIL  ${label}`);
  }
};

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => window.setTimeout(resolve, ms));

let act: (callback: () => Promise<void> | void) => Promise<void>;
let root: { render: (node: unknown) => void; unmount: () => void };

const bodyText = (): string => document.body.textContent ?? '';

const byText = <T extends Element>(
  text: string,
  selector = 'button, a, h1, h2, h3, h4, p, span, label, li',
  exact = false,
): T | null => {
  const nodes = Array.from(document.querySelectorAll<T>(selector));
  return (
    nodes.find((node) => {
      const value = (node.textContent ?? '').trim();
      return exact ? value === text : value.includes(text);
    }) ?? null
  );
};

const allByText = <T extends Element>(text: string, selector: string): T[] =>
  Array.from(document.querySelectorAll<T>(selector)).filter((node) =>
    (node.textContent ?? '').includes(text),
  );

const setValue = (element: Element, value: string): void => {
  const prototype =
    element instanceof window.HTMLTextAreaElement
      ? window.HTMLTextAreaElement.prototype
      : element instanceof window.HTMLSelectElement
        ? window.HTMLSelectElement.prototype
        : window.HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
  setter?.call(element, value);
  element.dispatchEvent(new window.Event('input', { bubbles: true }));
  element.dispatchEvent(new window.Event('change', { bubbles: true }));
};

const click = async (element: Element | null, label: string): Promise<void> => {
  if (!element) {
    failures.push(`missing element: ${label}`);
    return;
  }
  await act(async () => {
    element.dispatchEvent(
      new window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }),
    );
    await sleep(0);
  });
};

const submit = async (form: Element | null, label: string): Promise<void> => {
  if (!form) {
    failures.push(`missing form: ${label}`);
    return;
  }
  await act(async () => {
    form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
    await sleep(0);
  });
};

const field = (rootEl: ParentNode, selector: string, index = 0): HTMLElement | null =>
  (Array.from(rootEl.querySelectorAll(selector))[index] as HTMLElement | undefined) ?? null;

const setHash = async (hash: string): Promise<void> => {
  window.location.hash = hash;
  await act(async () => {
    window.dispatchEvent(new window.Event('hashchange'));
    await sleep(0);
  });
};

const main = async (): Promise<void> => {
  ({ act } = (await import('react')) as unknown as { act: typeof act });
  const { createRoot } = (await import('react-dom/client')) as unknown as {
    createRoot: (container: Element) => typeof root;
  };
  const { default: App } = (await import('../src/App')) as unknown as {
    default: () => unknown;
  };

  const container = document.createElement('div');
  container.id = 'root';
  document.body.appendChild(container);
  root = createRoot(container);

  await act(async () => {
    root.render((await import('react')).createElement(App));
    await sleep(10);
  });

  console.log('\n# Public site');
  const text = bodyText();
  check(text.includes('Chandi Ki Chai'), 'brand name renders');
  check(text.includes('Chandi ki garma-garam chai'), 'tagline renders');
  check(text.includes('72Q3+PG9, Majra, Dehradun'), 'address renders');
  check(text.includes('8077435448'), 'phone renders');
  check(text.includes('Message bhejein'), 'message form heading renders');
  check(text.includes('Google par 4.8 ★ · 35 reviews'), 'rating pill renders');
  check(text.includes('Masala Chai'), 'menu item renders');
  check(text.includes('Open 24 hours'), 'hours render');
  check(text.includes('Google Maps par dekhein'), 'maps button renders');

  console.log('\n# Customer message');
  const messageCard = allByText('Message bhejein', 'section')[0];
  const messageForm = messageCard?.querySelector('form') ?? null;
  setValue(field(messageForm, 'input', 0)!, 'Ramesh');
  setValue(field(messageForm, 'input', 1)!, '9812345678');
  setValue(field(messageForm, 'textarea', 0)!, '50 cups ka bulk order chahiye');
  await submit(messageForm, 'message form');
  await act(async () => sleep(20));

  const storedMessages = JSON.parse(localStorage.getItem('ckc-shop-messages-v1') ?? '[]');
  check(storedMessages.length === 1, 'message saved in localStorage');
  check(storedMessages[0]?.name === 'Ramesh', 'message keeps customer name');
  check(bodyText().includes('Message save ho gaya'), 'message success box appears');
  check(
    openedUrls.some((url) => url.startsWith('https://wa.me/918077435448')),
    'message opens WhatsApp chat for shop number',
  );

  console.log('\n# Admin setup');
  await setHash('admin');
  check(bodyText().includes('Admin Panel'), 'admin panel opens');
  check(bodyText().includes('Pehli baar?'), 'first-run setup copy shows');
  check(bodyText().includes('Website dekhein'), 'back to website button exists');

  const authForm = document.querySelector('.auth-card form');
  setValue(field(authForm, 'input', 0)!, 'owner@test.in');
  setValue(field(authForm, 'input', 1)!, 'chai123');
  setValue(field(authForm, 'input', 2)!, 'chai123');
  await submit(authForm, 'admin create');
  await act(async () => sleep(30));

  check(bodyText().includes('Yahan jo bhi save karoge'), 'admin dashboard banner shows');
  check(Boolean(byText('Shop Details', 'button')), 'shop details tab exists');
  check(Boolean(byText('Menu & Price', 'button')), 'menu tab exists');
  check(Boolean(byText('Photo / Video', 'button')), 'photo tab exists');
  check(Boolean(byText('Customer Messages', 'button')), 'messages tab exists');
  check(Boolean(byText('Password', 'button')), 'password tab exists');
  const account = JSON.parse(localStorage.getItem('ckc-shop-admin-account-v1') ?? 'null');
  check(Boolean(account?.salt && account?.hash), 'password stored as salted hash');
  check(!JSON.stringify(account).includes('chai123'), 'plain password never stored');

  console.log('\n# Admin edits shop details');
  const shopForm = document.querySelector('form.admin-tab');
  setValue(field(shopForm, 'input', 0)!, 'Chandi Ki Chai Test');
  setValue(field(shopForm, 'input', 1)!, 'Naya tagline test');
  const hoursInputs = Array.from(shopForm?.querySelectorAll('.hours-edit input') ?? []);
  check(hoursInputs.length === 7, 'seven per-day timing fields');
  setValue(hoursInputs[0]!, '7:00 AM – 11:00 PM');
  await submit(shopForm, 'shop details');
  await act(async () => sleep(20));

  const storedShop = JSON.parse(localStorage.getItem('ckc-shop-v1') ?? '{}');
  check(storedShop.name === 'Chandi Ki Chai Test', 'shop name saved');
  check(storedShop.tagline === 'Naya tagline test', 'tagline saved');
  check(storedShop.hours?.[0]?.value === '7:00 AM – 11:00 PM', 'monday hours saved');
  check(bodyText().includes('Shop details save ho gayi'), 'save toast appears');

  await click(byText('Menu & Price', 'button'), 'menu tab');
  const menuCard = allByText('Menu & price', 'div')[0]?.closest('.admin-card') ?? null;
  check(bodyText().includes('Masala Chai'), 'admin lists menu items');
  await click(byText('Naya item', 'button'), 'new menu item');
  const editor = document.querySelector('.editor-card');
  setValue(field(editor, 'input', 0)!, 'Kesar Chai');
  setValue(field(editor, 'input', 1)!, 'Special');
  setValue(field(editor, 'input', 2)!, '80');
  setValue(field(editor, 'textarea', 0)!, 'Kesar aur badam wali chai');
  await submit(editor, 'add menu item');
  await act(async () => sleep(20));
  const storedMenu = JSON.parse(localStorage.getItem('ckc-shop-menu-v1') ?? '[]');
  check(
    storedMenu.some((item: { name: string }) => item.name === 'Kesar Chai'),
    'new menu item saved',
  );

  console.log('\n# Admin reads messages and gallery');
  await click(byText('Customer Messages', 'button'), 'messages tab');
  check(bodyText().includes('50 cups ka bulk order chahiye'), 'customer message visible in admin');
  check(bodyText().includes('1 naye') || bodyText().includes('Naya'), 'unread badge shows');

  await click(byText('Photo / Video', 'button'), 'gallery tab');
  check(bodyText().includes('Nayi photo'), 'gallery add button shows');
  await click(byText('Nayi photo', 'button'), 'new photo');
  const galleryForm = document.querySelector('.editor-card form') ?? document.querySelector('.editor-card');
  setValue(field(galleryForm, 'input', 1)!, 'assets/shop-counter.svg');
  setValue(field(galleryForm, 'input', 2)!, 'Counter ki nayi photo');
  await submit(galleryForm, 'add gallery item');
  await act(async () => sleep(20));
  const storedGallery = JSON.parse(localStorage.getItem('ckc-shop-gallery-v1') ?? '[]');
  check(storedGallery.length === 5, 'new gallery item saved');

  console.log('\n# Live site after admin edits');
  await click(byText('Website dekhein', 'button'), 'website button');
  await act(async () => sleep(20));
  check(bodyText().includes('Chandi Ki Chai Test'), 'updated shop name is live');
  check(bodyText().includes('Naya tagline test'), 'updated tagline is live');
  check(bodyText().includes('Kesar Chai'), 'new menu item is live');
  check(bodyText().includes('Counter ki nayi photo'), 'new gallery caption is live');
  check(bodyText().includes('₹80'), 'new price renders');

  console.log('\n# WhatsApp order');
  const plus = document.querySelector('button[aria-label="Masala Chai add karein"]');
  await click(plus, 'add Masala Chai');
  const plus2 = document.querySelector('button[aria-label="Masala Chai add karein"]');
  await click(plus2, 'add Masala Chai again');
  const minus = document.querySelector('button[aria-label="Masala Chai kam karein"]');
  await click(minus, 'remove one Masala Chai');
  check(bodyText().includes('1 item'), 'cart bar counts items');

  const orderForm = document.querySelector('#order form');
  setValue(field(orderForm, 'input', 0)!, 'Sita');
  setValue(field(orderForm, 'input', 1)!, '9876500000');
  setValue(field(orderForm, 'input', 2)!, 'kam cheeni, zyada adrak');
  await submit(orderForm, 'order');
  await act(async () => sleep(20));
  const storedOrders = JSON.parse(localStorage.getItem('ckc-shop-orders-v1') ?? '[]');
  check(storedOrders.length === 1, 'order saved');
  check(storedOrders[0]?.total === 25, 'order total is correct');
  check(storedOrders[0]?.note === 'kam cheeni, zyada adrak', 'order note saved');
  const orderUrl = openedUrls.at(-1) ?? '';
  check(orderUrl.startsWith('https://wa.me/918077435448'), 'order opens shop WhatsApp');
  check(decodeURIComponent(orderUrl).includes('Masala Chai × 1'), 'order text lists items');
  check(bodyText().includes('Order save ho gaya'), 'order success box shows');

  console.log('\n# Admin sees order, changes status');
  await setHash('admin');
  await click(byText('Customer Messages', 'button'), 'messages tab (orders)');
  check(bodyText().includes('Sita'), 'order customer visible in admin');
  check(bodyText().includes('kam cheeni, zyada adrak'), 'order note visible in admin');
  const statusSelect = document.querySelector('.admin-order select');
  if (statusSelect) {
    await act(async () => {
      setValue(statusSelect, 'Confirm');
      await sleep(0);
    });
    await act(async () => sleep(10));
    const updatedOrders = JSON.parse(localStorage.getItem('ckc-shop-orders-v1') ?? '[]');
    check(updatedOrders[0]?.status === 'Confirm', 'order status updates');
  } else {
    failures.push('order status select missing');
  }

  console.log('\n# Password change');
  await click(byText('Password', 'button'), 'password tab');
  const passwordForm = document.querySelector('.admin-tab form');
  setValue(field(passwordForm, 'input', 0)!, 'chai123');
  setValue(field(passwordForm, 'input', 1)!, 'naya123');
  setValue(field(passwordForm, 'input', 2)!, 'naya123');
  await submit(passwordForm, 'change password');
  await act(async () => sleep(30));
  check(bodyText().includes('Password badal gaya'), 'password change confirmed');

  await click(byText('Logout', 'button'), 'logout');
  await act(async () => sleep(20));
  check(bodyText().includes('Pehli baar?') === false, 'logout returns to login (account exists)');
  const loginForm = document.querySelector('.auth-card form');
  setValue(field(loginForm, 'input', 0)!, 'owner@test.in');
  setValue(field(loginForm, 'input', 1)!, 'chai123');
  await submit(loginForm, 'old password login');
  await act(async () => sleep(30));
  check(bodyText().includes('Email ya password galat hai'), 'old password rejected');

  setValue(field(document.querySelector('.auth-card form'), 'input', 1)!, 'naya123');
  await submit(document.querySelector('.auth-card form'), 'new password login');
  await act(async () => sleep(30));
  check(bodyText().includes('Admin Panel') && bodyText().includes('Shop Details'), 'new password logs in');

  console.log('\n# Persistence across reload');
  await setHash('');
  await act(async () => {
    root.unmount();
    await sleep(10);
  });
  root = createRoot(container);
  await act(async () => {
    root.render((await import('react')).createElement(App));
    await sleep(10);
  });
  check(bodyText().includes('Chandi Ki Chai Test'), 'edited shop survives remount');
  check(bodyText().includes('Kesar Chai'), 'edited menu survives remount');

  console.log('\n# Console');
  const unexpected = consoleErrors.filter(
    (line) => !line.includes('not wrapped in act') && !line.includes('The current testing environment'),
  );
  check(unexpected.length === 0, `no console errors (${unexpected.length})`);
  if (unexpected.length > 0) {
    console.log(unexpected.slice(0, 8).join('\n'));
  }

  await act(async () => {
    root.unmount();
    await sleep(0);
  });

  console.log('\n----------------------------------------');
  if (failures.length > 0) {
    console.log(`${failures.length} check(s) failed:`);
    failures.forEach((failure) => console.log(` - ${failure}`));
    process.exit(1);
  } else {
    console.log('All checks passed.');
    process.exit(0);
  }
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

const watchdog = (globalThis as unknown as { setTimeout: typeof setTimeout }).setTimeout(() => {
  console.log('FAIL  ui-check timed out after 60s');
  process.exit(2);
}, 60_000);
watchdog.unref?.();
