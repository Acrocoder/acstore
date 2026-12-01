import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { demoProducts } from '../data/products.js';

const StoreContext = createContext(null);
const SESSION_KEY = 'ac-store-session';
const CART_KEY = 'ac-store-cart';
export const DEFAULT_WHATSAPP_NUMBER = '+250781991463';

async function decodeResponse(response) {
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || 'The request could not be completed.');
  return data;
}

function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    return Array.isArray(saved)
      ? saved
        .filter((item) => item && ['string', 'number'].includes(typeof item.id) &&
          Number.isInteger(item.quantity) && item.quantity > 0)
        .map((item) => ({ ...item, quantity: Math.min(item.quantity, 20) }))
      : [];
  } catch {
    localStorage.removeItem(CART_KEY);
    return [];
  }
}

export function StoreProvider({ children }) {
  const [products, setProducts] = useState(demoProducts);
  const [isDemo, setIsDemo] = useState(true);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogMessage, setCatalogMessage] = useState('');
  const [cart, setCart] = useState(readCart);
  const [token, setToken] = useState('');
  const [account, setAccount] = useState(null);
  const [accountType, setAccountType] = useState('');
  const [sessionReady, setSessionReady] = useState(false);
  const [storeConfig, setStoreConfig] = useState({ whatsappNumber: DEFAULT_WHATSAPP_NUMBER });
  const [storeConfigError, setStoreConfigError] = useState('');

  const api = useCallback(async (path, options = {}) => {
    const headers = { ...options.headers };
    if (options.body && typeof options.body !== 'string') {
      headers['Content-Type'] = 'application/json';
      options = { ...options, body: JSON.stringify(options.body) };
    }
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(path, { ...options, headers });
    return decodeResponse(response);
  }, [token]);

  const loadProducts = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const data = await decodeResponse(await fetch('/api/products'));
      setProducts(data);
      setIsDemo(false);
      setCatalogMessage('');
      setCart((items) => items.map((item) => {
        const latest = data.find((product) => String(product.id) === String(item.id)) ||
          data.find((product) => product.name === item.name &&
            product.category === item.category &&
            product.subCategory === item.subCategory);
        return latest
          ? { ...latest, quantity: Math.min(item.quantity, Number(latest.stock), 20) }
          : null;
      }).filter((item) => item && item.quantity > 0));
      return true;
    } catch (error) {
      setProducts(demoProducts);
      setIsDemo(true);
      setCatalogMessage(error.message);
      return false;
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => { loadProducts(); }, [loadProducts]);

  useEffect(() => {
    let active = true;
    fetch('/api/store-config')
      .then(decodeResponse)
      .then((config) => {
        if (active) {
          setStoreConfig({
            ...config,
            whatsappNumber: String(config.whatsappNumber || '').trim() || DEFAULT_WHATSAPP_NUMBER,
          });
          setStoreConfigError('');
        }
      })
      .catch((error) => {
        if (active) setStoreConfigError(error.message);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (!saved) {
      setSessionReady(true);
      return () => { active = false; };
    }

    try {
      const session = JSON.parse(saved);
      if (!session.token || !['customer', 'admin'].includes(session.type)) throw new Error('Invalid session');
      setToken(session.token);
      setAccountType(session.type);
      fetch(session.type === 'admin' ? '/api/admin/me' : '/api/auth/me', {
        headers: { Authorization: `Bearer ${session.token}` },
      }).then(decodeResponse).then((user) => {
        if (active) setAccount(user);
      }).catch(() => {
        sessionStorage.removeItem(SESSION_KEY);
        if (active) {
          setToken('');
          setAccountType('');
        }
      }).finally(() => {
        if (active) setSessionReady(true);
      });
    } catch {
      sessionStorage.removeItem(SESSION_KEY);
      setSessionReady(true);
    }

    return () => { active = false; };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      setCatalogMessage('Your browser could not save the shopping bag. It will reset when you leave this page.');
    }
  }, [cart]);

  const signIn = useCallback(async (path, credentials, type) => {
    const result = await api(path, { method: 'POST', body: credentials });
    setToken(result.token);
    setAccount(result.account);
    setAccountType(type);
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token: result.token, type }));
    return result.account;
  }, [api]);

  const signOut = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
    setToken('');
    setAccount(null);
    setAccountType('');
  }, []);

  const addToCart = useCallback((product) => {
    const current = cart.find((item) => String(item.id) === String(product.id));
    const limit = Math.min(Number(product.stock), 20);
    if (!Number.isInteger(limit) || limit < 1 || (current?.quantity || 0) >= limit) return false;

    setCart((items) => current
      ? items.map((item) => String(item.id) === String(product.id)
        ? { ...product, quantity: Math.min(item.quantity + 1, limit) }
        : item)
      : [...items, { ...product, quantity: 1 }]);
    return true;
  }, [cart]);

  const changeQuantity = useCallback((productId, amount) => {
    setCart((items) => items
      .map((item) => String(item.id) === String(productId)
        ? { ...item, quantity: Math.min(item.quantity + amount, Number(item.stock), 20) }
        : item)
      .filter((item) => item.quantity > 0));
  }, []);

  const removeFromCart = useCallback((productId) => {
    setCart((items) => items.filter((item) => String(item.id) !== String(productId)));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);
  const cartTotal = cart.reduce((total, item) => total + Number(item.price) * item.quantity, 0);
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const value = useMemo(() => ({
    products, isDemo, catalogLoading, catalogMessage, loadProducts, cart, cartTotal, cartCount,
    addToCart, changeQuantity, removeFromCart, clearCart,
    token, account, accountType, sessionReady, signIn, signOut, api,
    storeConfig, storeConfigError,
  }), [
    products, isDemo, catalogLoading, catalogMessage, loadProducts, cart, cartTotal, cartCount,
    addToCart, changeQuantity, removeFromCart, clearCart,
    token, account, accountType, sessionReady, signIn, signOut, api,
    storeConfig, storeConfigError,
  ]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used inside StoreProvider.');
  return context;
}
