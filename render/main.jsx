import React from 'react';
import { createRoot } from 'react-dom/client';
import ShopLedger from '../app/shop-ledger.jsx';
import './style.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ShopLedger />
  </React.StrictMode>,
);
