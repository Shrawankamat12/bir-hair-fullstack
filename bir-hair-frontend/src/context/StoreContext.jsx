import {
  createContext,
  useContext,
  useMemo,
  useState,
  useCallback,
  useEffect,
  useRef,
} from 'react';

import {
  authApi,
  cartApi,
  wishlistApi,
  couponsApi,
  settingsApi,
} from '../lib/resources';

import {
  normalizeProduct,
  normalizeVariant,
} from '../lib/normalize';

import { getBulkDiscountPerUnit } from '../lib/pricing';

import { ApiError } from '../lib/api';
import { persistCurrencySettings, readCurrencySettings } from '../lib/format';

const StoreContext = createContext(null);
const GUEST_CART_STORAGE_KEY = 'bir-hair-guest-cart';

function readGuestCart() {
  if (typeof window === 'undefined') return [];
  try {
    const stored = window.localStorage.getItem(GUEST_CART_STORAGE_KEY);
    const items = stored ? JSON.parse(stored) : [];
    return Array.isArray(items) ? items.filter((item) => item?.id && Number.isSafeInteger(item.qty) && item.qty > 0) : [];
  } catch {
    return [];
  }
}

// Used only until the real /settings response arrives (or if it fails) —
// matches the values Setting.js's schema itself defaults to, so behaviour
// is identical to before this was made dynamic.
const DEFAULT_SETTINGS = {
  catalogCurrency: 'INR',
  checkoutCurrency: 'USD',
  catalogToCheckoutRate: 0.012,
  freeShippingThreshold: 15000,
  flatShippingRate: 15,
  expressShippingRate: 999,
  taxRate: 0,
  taxLabel: 'GST',
  codEnabled: true,
};


/* ============================================================
   CART NORMALIZER
============================================================ */

function normalizeCartItem(item) {
  const product = normalizeProduct(item.product);
  const variant = item.variant
    ? normalizeVariant(item.variant)
    : null;

  return {
    ...product,

    ...(variant && {
      length: variant.length ?? product.length,
      color: variant.color ?? product.color,
      texture: variant.texture ?? product.texture,
      hairType: variant.hairType ?? product.hairType,
      weight: variant.weight ?? product.weight,
      sku: variant.sku ?? product.sku,
      price: variant.price ?? product.price,
      mrp: variant.mrp ?? product.mrp,
      image: variant.image || product.image,
    }),

    variantId: variant?.id || null,
    qty: item.qty,
  };
}


/* ============================================================
   PROVIDER
============================================================ */

export function StoreProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [cart, setCart] = useState(readGuestCart);
  const [wishlist, setWishlist] = useState([]);
  const [toast, setToast] = useState(null);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [settings, setSettings] = useState(() => ({
    ...DEFAULT_SETTINGS,
    ...readCurrencySettings(),
  }));

  const pendingGuestCart = useRef(null);
  if (pendingGuestCart.current === null) {
    pendingGuestCart.current = cart.map(({ id, qty, variantId }) => ({ id, qty, variantId: variantId || null }));
  }
  const pendingGuestWishlist = useRef([]);

  /* ============================================================
     SETTINGS (shipping / tax / payment config — admin-editable)
  ============================================================ */

  useEffect(() => {
    let cancelled = false;
    settingsApi
      .get()
      .then((res) => {
        if (!cancelled && res?.data) {
          const nextSettings = { ...DEFAULT_SETTINGS, ...readCurrencySettings(), ...res.data };
          setSettings((prev) => ({ ...prev, ...nextSettings }));
          persistCurrencySettings(nextSettings);
        }
      })
      .catch(() => {
        // Keep DEFAULT_SETTINGS — better to fall back to the old hardcoded
        // behaviour than to break checkout if /settings is unreachable.
      });
    return () => {
      cancelled = true;
    };
  }, []);


  /* ============================================================
     TOAST
  ============================================================ */

  const showToast = useCallback(
    (message, type = 'success') => {
      setToast({
        message,
        type,
      });

      window.clearTimeout(showToast._t);

      showToast._t = window.setTimeout(
        () => setToast(null),
        2600
      );
    },
    []
  );


  const showError = useCallback(
    (
      err,
      fallback = 'Something went wrong'
    ) => {
      showToast(
        err instanceof ApiError
          ? err.message
          : fallback,
        'error'
      );
    },
    [showToast]
  );

  /* ============================================================
     CART
  ============================================================ */

  const refreshCart = useCallback(async () => {
    try {
      const res = await cartApi.get();

      setCart(
        (res.data?.items || [])
          .map(normalizeCartItem)
      );
    } catch {
      // Guest / unauthenticated user
    }
  }, []);


  /* ============================================================
     WISHLIST
  ============================================================ */

  const refreshWishlist = useCallback(async () => {
    try {
      const res = await wishlistApi.get();

      setWishlist(
        (res.data?.products || [])
          .map(normalizeProduct)
      );
    } catch {
      // Ignore
    }
  }, []);


  /* ============================================================
     GUEST DATA SYNC
  ============================================================ */

  const syncGuestDataToBackend =
    useCallback(async () => {
      while (pendingGuestCart.current.length) {
        const item = pendingGuestCart.current[0];
        await cartApi.add(item.id, item.qty, item.variantId);
        pendingGuestCart.current.shift();
      }

      while (pendingGuestWishlist.current.length) {
        const product = pendingGuestWishlist.current[0];
        try {
          await wishlistApi.toggle(product.id);
          pendingGuestWishlist.current.shift();
        } catch (error) {
          console.error('Could not sync guest wishlist item:', error.message);
          break;
        }
      }
    }, []);

  const syncPendingGuestData = useCallback(async () => {
    if (!user) return;
    try {
      if (pendingGuestCart.current.length > 0) await syncGuestDataToBackend();
      await refreshCart();
    } catch (error) {
      showError(error, 'Could not sync your cart. Please try again.');
    }
  }, [user, syncGuestDataToBackend, refreshCart, showError]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (user && pendingGuestCart.current.length === 0) {
      window.localStorage.removeItem(GUEST_CART_STORAGE_KEY);
      return;
    }
    try {
      window.localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(cart));
    } catch (error) {
      console.error('Could not persist guest cart:', error.message);
    }
  }, [cart, user]);

  useEffect(() => {
    let cancelled = false;
    async function bootstrapSession() {
      try {
        const res = await authApi.me();
        if (cancelled) return;
        if (res.user) {
          let cartSyncComplete = true;
          try {
            await syncGuestDataToBackend();
          } catch (error) {
            cartSyncComplete = false;
            showError(error, 'Could not sync your cart. Your saved cart is still available here.');
          }
          if (cancelled) return;
          setUser(res.user);
          if (cartSyncComplete) await refreshCart();
          await refreshWishlist();
        } else {
          setUser(null);
        }
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setAuthChecked(true);
      }
    }
    bootstrapSession();
    return () => {
      cancelled = true;
    };
  }, [refreshCart, refreshWishlist, showError, syncGuestDataToBackend]);

  useEffect(() => {
    if (!user || pendingGuestCart.current.length === 0) return undefined;
    syncPendingGuestData();
    return undefined;
  }, [user, syncPendingGuestData]);


  /* ============================================================
     LOGIN
  ============================================================ */

  const login = useCallback(
    async (email, password) => {
      const res = await authApi.login({
        email,
        password,
      });

      let cartSynced = true;
      try {
        await syncGuestDataToBackend();
      } catch (error) {
        cartSynced = false;
        showError(error, 'Sign-in succeeded, but your cart could not sync. Your saved cart is still available.');
      }
      setUser(res.user);

      await Promise.all([
        cartSynced ? refreshCart() : Promise.resolve(),
        refreshWishlist(),
      ]);

      showToast(
        `Welcome back, ${
          res.user.name?.split(' ')[0] || 'User'
        }!`
      );

      return res.user;
    },
    [
      syncGuestDataToBackend,
      refreshCart,
      refreshWishlist,
      showToast,
      showError,
    ]
  );


  /* ============================================================
     REGISTER
  ============================================================ */

  const register = useCallback(
    async (payload) => {
      const res =
        await authApi.register(payload);

      let cartSynced = true;
      try {
        await syncGuestDataToBackend();
      } catch (error) {
        cartSynced = false;
        showError(error, 'Account created, but your cart could not sync. Your saved cart is still available.');
      }
      setUser(res.user);

      await Promise.all([
        cartSynced ? refreshCart() : Promise.resolve(),
        refreshWishlist(),
      ]);

      showToast(
        `Welcome to B.I.R, ${
          res.user.name?.split(' ')[0] || 'User'
        }!`
      );

      return res.user;
    },
    [
      syncGuestDataToBackend,
      refreshCart,
      refreshWishlist,
      showToast,
      showError,
    ]
  );


  /* ============================================================
     FORGOT PASSWORD
  ============================================================ */

  const forgotPassword =
    useCallback(
      async (email) => {
        const res =
          await authApi.forgotPassword(
            email
          );

        showToast(
          res.message ||
            'If this email is registered, a password reset link has been generated.'
        );

        return res;
      },
      [showToast]
    );


  /* ============================================================
     RESET PASSWORD
  ============================================================ */

  const resetPassword =
    useCallback(
      async (
        token,
        password
      ) => {
        const res =
          await authApi.resetPassword({
            token,
            password,
          });

        showToast(
          res.message ||
            'Password reset successfully'
        );

        return res;
      },
      [showToast]
    );


  /* ============================================================
     LOGOUT
  ============================================================ */

  const logout = useCallback(
    async () => {
      await authApi
        .logout()
        .catch(() => {});

      pendingGuestCart.current = [];
      pendingGuestWishlist.current = [];
      setUser(null);
      setCart([]);
      setWishlist([]);
      setAppliedCoupon(null);

      showToast('Signed out');
    },
    [showToast]
  );


  /* ============================================================
     CART ACTIONS
  ============================================================ */

  const addToCart = useCallback(
    (
      product,
      qty = 1
    ) => {
      const variantId = product.variantId || null;
      if ((product.hasVariants || product.variants?.length) && !variantId) {
        showToast('Choose a product option from its details before adding it to your cart.', 'error');
        return;
      }
      if (!Number.isSafeInteger(qty) || qty < 1) {
        showToast('Choose a valid quantity.', 'error');
        return;
      }

      const addLocally = () => {
        const pending = pendingGuestCart.current.find(
          (item) => item.id === product.id && String(item.variantId || '') === String(variantId || '')
        );
        if (pending) pending.qty += qty;
        else pendingGuestCart.current.push({ id: product.id, qty, variantId });

        setCart((prev) => {
          const existing = prev.find(
            (item) => item.id === product.id && String(item.variantId || '') === String(variantId || '')
          );
          if (existing) {
            return prev.map((item) => (
              item.id === product.id && String(item.variantId || '') === String(variantId || '')
                ? { ...item, qty: item.qty + qty }
                : item
            ));
          }
          return [...prev, { ...product, variantId, qty }];
        });
      };

      if (user && pendingGuestCart.current.length === 0) {
        cartApi
          .add(
            product.id,
            qty,
            variantId
          )
          .then((res) => {
            setCart(
              (res.data?.items || [])
                .map(normalizeCartItem)
            );
          })
          .catch((err) =>
            showError(
              err,
              'Could not add to cart'
            )
          );
      } else {
        addLocally();
        if (user) syncPendingGuestData();
      }

      showToast(
        `Added "${product.name}" to cart`
      );
    },
    [
      user,
      showToast,
      showError,
      syncPendingGuestData,
    ]
  );


  const removeFromCart =
    useCallback(
      (id, variantId = null) => {
        const pendingItem = pendingGuestCart.current.some(
          (item) => item.id === id && String(item.variantId || '') === String(variantId || '')
        );
        if (user && !pendingItem) {
          cartApi
            .remove(id, variantId)
            .then((res) => {
              setCart(
                (res.data?.items || [])
                  .map(normalizeCartItem)
              );
            })
            .catch((err) =>
              showError(
                err,
                'Could not remove item'
              )
            );
        } else {
          pendingGuestCart.current = pendingGuestCart.current.filter(
            (item) => item.id !== id || String(item.variantId || '') !== String(variantId || '')
          );
          setCart((prev) =>
            prev.filter(
              (i) => i.id !== id || String(i.variantId || '') !== String(variantId || '')
            )
          );
          if (user) syncPendingGuestData();
        }
      },
      [user, showError, syncPendingGuestData]
    );


  const updateQty =
    useCallback(
      (id, qty, variantId = null) => {
        const safeQty =
          Math.max(1, qty);

        const pendingItem = pendingGuestCart.current.find(
          (item) => item.id === id && String(item.variantId || '') === String(variantId || '')
        );
        if (user && !pendingItem) {
          cartApi
            .update(
              id,
              safeQty,
              variantId
            )
            .then((res) => {
              setCart(
                (res.data?.items || [])
                  .map(normalizeCartItem)
              );
            })
            .catch((err) =>
              showError(
                err,
                'Could not update quantity'
              )
            );
        } else {
          if (pendingItem) pendingItem.qty = safeQty;
          setCart((prev) =>
            prev.map((i) =>
              i.id === id && String(i.variantId || '') === String(variantId || '')
                ? {
                    ...i,
                    qty: safeQty,
                  }
                : i
            )
          );
          if (user) syncPendingGuestData();
        }
      },
      [user, showError, syncPendingGuestData]
    );


  const clearCart =
    useCallback(
      () => {
        pendingGuestCart.current = [];
        setCart([]);
      },
      []
    );


  /* ============================================================
     COUPON
  ============================================================ */

  const applyCoupon =
    useCallback(
      async (
        code,
        subtotal
      ) => {
        const res =
          await couponsApi.apply(
            code,
            subtotal
          );

        setAppliedCoupon(
          res.data
        );

        showToast(
          `Coupon "${res.data.code}" applied`
        );

        return res.data;
      },
      [showToast]
    );


  const clearCoupon =
    useCallback(
      () =>
        setAppliedCoupon(null),
      []
    );


  /* ============================================================
     WISHLIST
  ============================================================ */

  const toggleWishlist =
    useCallback(
      (product) => {
        if (user) {
          wishlistApi
            .toggle(product.id)
            .then((res) => {
              const products =
                (
                  res.data
                    ?.products || []
                ).map(
                  normalizeProduct
                );

              setWishlist(products);

              const stillIn =
                products.some(
                  (p) =>
                    p.id ===
                    product.id
                );

              showToast(
                stillIn
                  ? `Saved "${product.name}" to wishlist`
                  : `Removed "${product.name}" from wishlist`
              );
            })
            .catch((err) =>
              showError(
                err,
                'Could not update wishlist'
              )
            );
        } else {
          setWishlist((prev) => {
            const exists =
              prev.find(
                (i) =>
                  i.id ===
                  product.id
              );

            if (exists) {
              pendingGuestWishlist.current =
                pendingGuestWishlist.current.filter(
                  (p) =>
                    p.id !==
                    product.id
                );

              showToast(
                `Removed "${product.name}" from wishlist`
              );

              return prev.filter(
                (i) =>
                  i.id !==
                  product.id
              );
            }

            pendingGuestWishlist.current.push(
              product
            );

            showToast(
              `Saved "${product.name}" to wishlist`
            );

            return [
              ...prev,
              product,
            ];
          });
        }
      },
      [
        user,
        showToast,
        showError,
      ]
    );


  /* ============================================================
     CALCULATIONS
  ============================================================ */

  const cartCount =
    useMemo(
      () =>
        cart.reduce(
          (n, i) =>
            n + i.qty,
          0
        ),
      [cart]
    );


  const cartSubtotal =
    useMemo(
      () =>
        cart.reduce(
          (n, i) =>
            n +
            i.price *
              i.qty,
          0
        ),
      [cart]
    );


  const cartMrpTotal =
    useMemo(
      () =>
        cart.reduce(
          (n, i) =>
            n +
            i.mrp *
              i.qty,
          0
        ),
      [cart]
    );


  /** Real per-line bulk/wholesale quantity discount — see lib/pricing.js.
   *  This used to only exist in ProductDetail's marketing table; it now
   *  actually reduces the amount charged, using the exact same tiers. */
  const cartBulkDiscount =
    useMemo(
      () =>
        cart.reduce(
          (n, i) =>
            n + getBulkDiscountPerUnit(i.price, i.qty) * i.qty,
          0
        ),
      [cart]
    );


  /** Subtotal after the bulk-quantity discount, before coupon/shipping/tax. */
  const netSubtotal =
    useMemo(
      () => Math.max(0, cartSubtotal - cartBulkDiscount),
      [cartSubtotal, cartBulkDiscount]
    );


  /** Shipping charge for the given method, read from admin Settings instead
   *  of ever being hardcoded again. Mirrors order.service.js's backend
   *  calculation so what the customer sees matches what they're charged. */
  const getShippingCharge =
    useCallback(
      (method = 'standard') => {
        if (!cart.length) return 0;
        if (method === 'express') {
          return settings.expressShippingRate ?? DEFAULT_SETTINGS.expressShippingRate;
        }
        const threshold = settings.freeShippingThreshold ?? DEFAULT_SETTINGS.freeShippingThreshold;
        const flatRate = settings.flatShippingRate ?? DEFAULT_SETTINGS.flatShippingRate;
        return netSubtotal > threshold ? 0 : flatRate;
      },
      [cart.length, netSubtotal, settings]
    );


  /** Tax for a given taxable amount (post-discount, pre-shipping), read
   *  from admin Settings. Returns 0 whenever no tax rate is configured. */
  const getTax =
    useCallback(
      (taxableAmount) => {
        const rate = settings.taxRate || 0;
        if (!rate) return 0;
        return Math.round((Math.max(0, taxableAmount) * rate) / 100);
      },
      [settings]
    );


  const isWishlisted =
    useCallback(
      (id) =>
        wishlist.some(
          (i) => i.id === id
        ),
      [wishlist]
    );


  /* ============================================================
     CONTEXT VALUE
  ============================================================ */

  const value = {
    user,
    authChecked,

    login,
    register,
    logout,

    forgotPassword,
    resetPassword,

    cart,
    addToCart,
    removeFromCart,
    updateQty,
    clearCart,

    cartCount,
    cartSubtotal,
    cartMrpTotal,
    cartBulkDiscount,
    netSubtotal,

    settings,
    getShippingCharge,
    getTax,

    wishlist,
    toggleWishlist,
    isWishlisted,

    appliedCoupon,
    applyCoupon,
    clearCoupon,

    toast,
    showToast,
    showError,
  };


  return (
    <StoreContext.Provider value={value}>
      {children}
    </StoreContext.Provider>
  );
}


/* ============================================================
   HOOK
============================================================ */

export function useStore() {
  const ctx =
    useContext(StoreContext);

  if (!ctx) {
    throw new Error(
      'useStore must be used within StoreProvider'
    );
  }

  return ctx;
}