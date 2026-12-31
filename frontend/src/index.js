import React, { useContext, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './style/global.css';
import App from './App';
import { AuthContext, AuthProvider } from './context/AuthContext';
import { Provider, useDispatch } from 'react-redux';
import store from './redux/store';
import { setCartOwner } from './redux/cartSlice';

const CartOwnerSync = () => {
  const { user } = useContext(AuthContext);
  const dispatch = useDispatch();
  const ownerKey = user?.id || user?._id || user?.email || 'guest';

  useEffect(() => {
    dispatch(setCartOwner(ownerKey));
  }, [dispatch, ownerKey]);

  return null;
};


const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <Provider store={store}>
    <AuthProvider>
      <CartOwnerSync />
      <App />
    </AuthProvider>
  </Provider>
);


