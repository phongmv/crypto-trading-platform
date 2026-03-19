import WebSocket from 'ws';
import Decimal from 'decimal.js';

class PriceService {
  constructor() {
    this.prices = {
      BTC: new Decimal('0'),
      ETH: new Decimal('0'),
      SOL: new Decimal('0'),
    };
    this.ws = null;
    this.subscribers = [];
    this.orderChecker = null; // Callback for checking orders
    this.reconnectInterval = 5000;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
  }

  /**
   * Start the Binance WebSocket connection
   */
  start() {
    this.connect();
  }

  /**
   * Connect to Binance WebSocket for ticker updates
   */
  connect() {
    try {
      // Binance spot market streams - ticker with best bid/ask
      const stream = 'btcusdt@ticker/ethusdt@ticker/solusdt@ticker';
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
        if (symbol === 'BTCUSDT') {
          this.prices.BTC = price;
          this.notifySubscribers({ symbol: 'BTC', price: price.toString() });
        } else if (symbol === 'ETHUSDT') {
          this.prices.ETH = price;
          this.notifySubscribers({ symbol: 'ETH', price: price.toString() });
        } else if (symbol === 'SOLUSDT') {
          this.prices.SOL = price;
          this.notifySubscribers({ symbol: 'SOL', price: price.toString() });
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
  }
}

export default new PriceService();

