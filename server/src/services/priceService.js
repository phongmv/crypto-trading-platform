import WebSocket from 'ws';
import Decimal from 'decimal.js';

class PriceService {
  constructor() {
    this.prices = {
      BTC: new Decimal('0'),
      ETH: new Decimal('0'),
      SOL: new Decimal('0'),
      XRP: new Decimal('0'),
      ADA: new Decimal('0'),
      DOGE: new Decimal('0'),
      MATIC: new Decimal('0'),
      LINK: new Decimal('0'),
    };
    this.ws = null;
    this.subscribers = [];
    this.orderChecker = null; // Callback for checking orders
    this.reconnectInterval = 5000;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.restRefreshTimer = null;
  }

  /**
   * Start the Binance WebSocket connection
   */
  start() {
    // Seed initial prices so UI doesn't show all zeros
    this.seedFromRest().catch(() => {});

    // Periodic REST refresh to ensure continuous realtime updates
    // This acts as a fallback if Binance WS is blocked/silent and provides
    // a minimum update frequency even if WS isn't delivering ticks
    this.restRefreshTimer = setInterval(() => {
      this.seedFromRest().catch(() => {});
    }, 2000); // Every 2 seconds for more frequent updates

    this.connect();
  }

  async seedFromRest() {
    try {
      const symbols = ['BTCUSDT','ETHUSDT','SOLUSDT','XRPUSDT','ADAUSDT','DOGEUSDT','MATICUSDT','LINKUSDT'];
      const url = `https://api.binance.com/api/v3/ticker/price?symbols=${encodeURIComponent(JSON.stringify(symbols))}`;
      const res = await fetch(url);
      if (!res.ok) return;
      const arr = await res.json();

      const symbolMap = {
        BTCUSDT: 'BTC',
        ETHUSDT: 'ETH',
        SOLUSDT: 'SOL',
        XRPUSDT: 'XRP',
        ADAUSDT: 'ADA',
        DOGEUSDT: 'DOGE',
        MATICUSDT: 'MATIC',
        LINKUSDT: 'LINK',
      };

      for (const item of Array.isArray(arr) ? arr : []) {
        const mapped = symbolMap[item.symbol];
        if (!mapped) continue;
        const price = new Decimal(String(item.price));
        if (price.lte(0)) continue;
        this.prices[mapped] = price;
        this.notifySubscribers({ symbol: mapped, price: price.toString() });
      }
    } catch (e) {
      // silent
    }
  }

  /**
   * Connect to Binance WebSocket for ticker updates
   */
  connect() {
    try {
      // Binance spot market streams - ticker with best bid/ask
      const stream = 'btcusdt@ticker/ethusdt@ticker/solusdt@ticker/xrpusdt@ticker/adausdt@ticker/dogeusdt@ticker/maticusdt@ticker/linkusdt@ticker';
      const wsUrl = `wss://stream.binance.com:9443/stream?streams=${stream}`;

      this.ws = new WebSocket(wsUrl);

      this.ws.on('open', () => {
        console.log('✅ Connected to Binance WebSocket');
        this.reconnectAttempts = 0;
      });

      this.ws.on('message', (data) => {
        this.handleMessage(data);
      });

      this.ws.on('error', (error) => {
        console.error('❌ WebSocket error:', error.message);
      });

      this.ws.on('close', () => {
        console.log('⚠️  WebSocket closed. Reconnecting...');
        this.reconnect();
      });
    } catch (error) {
      console.error('Failed to connect to Binance:', error.message);
      this.reconnect();
    }
  }

  /**
   * Handle incoming WebSocket messages
   */
  handleMessage(data) {
    try {
      const message = JSON.parse(data);

      if (message.data && message.data.s) {
        const symbol = message.data.s;
        const price = new Decimal(message.data.c); // Close price

        // Map symbol to our trading symbols
        const symbolMap = {
          'BTCUSDT': 'BTC',
          'ETHUSDT': 'ETH',
          'SOLUSDT': 'SOL',
          'XRPUSDT': 'XRP',
          'ADAUSDT': 'ADA',
          'DOGEUSDT': 'DOGE',
          'MATICUSDT': 'MATIC',
          'LINKUSDT': 'LINK',
        };

        const mappedSymbol = symbolMap[symbol];
        if (mappedSymbol) {
          this.prices[mappedSymbol] = price;
          this.notifySubscribers({ symbol: mappedSymbol, price: price.toString() });
        }
      }
    } catch (error) {
      console.error('Error parsing WebSocket message:', error.message);
    }
  }

  /**
   * Reconnect with exponential backoff
   */
  reconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = this.reconnectInterval * Math.pow(2, this.reconnectAttempts - 1);
      console.log(`Reconnecting in ${delay}ms... (Attempt ${this.reconnectAttempts})`);
      setTimeout(() => this.connect(), delay);
    } else {
      console.error('Max reconnection attempts reached');
    }
  }

  /**
   * Get current price for a symbol
   */
  getPrice(symbol) {
    return this.prices[symbol] || new Decimal('0');
  }

  /**
   * Get all current prices
   */
  getAllPrices() {
    return {
      BTC: this.prices.BTC.toString(),
      ETH: this.prices.ETH.toString(),
      SOL: this.prices.SOL.toString(),
      XRP: this.prices.XRP.toString(),
      ADA: this.prices.ADA.toString(),
      DOGE: this.prices.DOGE.toString(),
      MATIC: this.prices.MATIC.toString(),
      LINK: this.prices.LINK.toString(),
    };
  }

  /**
   * Subscribe to price updates
   */
  subscribe(callback) {
    this.subscribers.push(callback);
    // Return unsubscribe function
    return () => {
      this.subscribers = this.subscribers.filter((cb) => cb !== callback);
    };
  }

  /**
   * Notify all subscribers of price updates
   */
  notifySubscribers(priceUpdate) {
    console.log(`📊 Broadcasting ${priceUpdate.symbol}: $${priceUpdate.price}`);

    this.subscribers.forEach((callback) => {
      try {
        callback(priceUpdate);
      } catch (error) {
        console.error('Error in price subscriber:', error.message);
      }
    });

    // Check if any orders need to be executed
    if (this.orderChecker) {
      try {
        this.orderChecker(priceUpdate.symbol, parseFloat(priceUpdate.price));
      } catch (error) {
        console.error('Error checking orders:', error.message);
      }
    }
  }

  /**
   * Set order checker callback (called when prices update)
   */
  setOrderChecker(callback) {
    this.orderChecker = callback;
  }

  /**
   * Close WebSocket connection
   */
  close() {
    if (this.ws) {
      this.ws.close();
    }
    if (this.restRefreshTimer) {
      clearInterval(this.restRefreshTimer);
      this.restRefreshTimer = null;
    }
  }
}

export default new PriceService();
