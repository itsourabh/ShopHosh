import { createSlice } from '@reduxjs/toolkit';

const cartStorageKey = (ownerKey) => `shopnest-cart:${encodeURIComponent(ownerKey || 'guest')}`;

const currentOwnerKey = () => {
  try {
    const user = JSON.parse(localStorage.getItem('userInfo') || 'null');
    return user?.id || user?._id || user?.email || 'guest';
  } catch (_error) {
    return 'guest';
  }
};

const readSavedCart = (ownerKey) => {
  try {
    const stored = localStorage.getItem(cartStorageKey(ownerKey));
    const savedCart = JSON.parse(stored || '[]');
    return Array.isArray(savedCart) ? savedCart : [];
  } catch (_error) {
    return [];
  }
};

// Remove the old shared cart key so it cannot appear as the guest's cart after logout.
try {
  localStorage.removeItem('cartItem');
} catch (_error) {
  // Storage may be unavailable in restricted browser contexts.
}

const initialOwnerKey = currentOwnerKey();
const initialState = {
  ownerKey: initialOwnerKey,
  cartItems: readSavedCart(initialOwnerKey)
};

const persistCart = (state) => {
  localStorage.setItem(cartStorageKey(state.ownerKey), JSON.stringify(state.cartItems));
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    setCartOwner: (state, action) => {
      const ownerKey = action.payload || 'guest';
      if (state.ownerKey === ownerKey) return;
      state.ownerKey = ownerKey;
      state.cartItems = readSavedCart(ownerKey);
    },
    addToCart: (state, action) => {
      const product = action.payload;
      const id = product?._id || product?.id;
      if (!id) return;
      const quantity = Number.isInteger(product.quantity) && product.quantity > 0 ? product.quantity : 1;
      const { quantity: _requestedQuantity, ...productDetails } = product;
      const existingItem = state.cartItems.find((item) => item.id === id);
      if (existingItem) existingItem.quantity += quantity;
      else state.cartItems.push({ ...productDetails, id, quantity });
      persistCart(state);
    },
    updateQuantity: (state, action) => {
      const { id, quantity } = action.payload;
      const item = state.cartItems.find((cartItem) => cartItem.id === id);
      if (!item || !Number.isInteger(quantity)) return;
      if (quantity < 1) state.cartItems = state.cartItems.filter((cartItem) => cartItem.id !== id);
      else item.quantity = quantity;
      persistCart(state);
    },
    removeFromCart: (state, action) => {
      state.cartItems = state.cartItems.filter((item) => item.id !== action.payload);
      persistCart(state);
    },
    clearCart: (state) => {
      state.cartItems = [];
      localStorage.removeItem(cartStorageKey(state.ownerKey));
    }
  }
});

export const { setCartOwner, addToCart, updateQuantity, removeFromCart, clearCart } = cartSlice.actions;
export default cartSlice.reducer;
