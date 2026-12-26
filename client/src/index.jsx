/**
 * Client entry point. PriceProvider sits above App so prices load before login.
 */
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { PriceProvider } from './contexts/PriceContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <PriceProvider>
      <App />
    </PriceProvider>
  </React.StrictMode>
);

