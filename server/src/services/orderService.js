import Decimal from 'decimal.js';
import tradeService from './tradeService.js';

/**
 * Order Service
 * Manages automatic buy/sell orders with trigger prices
 */
class OrderService {
  constructor(prisma) {
    this.prisma = prisma;
  }
  /**
   * Create a new order
   * @param {number} userId - User ID
   * @param {string} symbol - Crypto symbol (BTC, ETH, SOL, XRP, ADA, DOGE, MATIC, LINK)
   * @param {string} tradeType - BUY or SELL
   * @param {string} condition - Condition for triggering the order (ABOVE, BELOW)
   * @param {number} targetPrice - Price at which to execute the order
   * @param {number} quantity - Amount to buy/sell
   * @returns {Promise<Object>} Created order
   */
  async createOrder(userId, symbol, tradeType, condition, targetPrice, quantity) {
    try {
      const order = await this.prisma.pendingOrder.create({
        data: {
          userId,
          symbol,
          tradeType,
          condition,
          targetPrice: new Decimal(targetPrice),
          quantity: new Decimal(quantity),
          status: 'ACTIVE',
        },
      });

      console.log(
        `✅ Order created: ${symbol} ${tradeType} when ${condition} ${targetPrice}`
      );

      return {
        ...order,
        targetPrice: order.targetPrice.toString(),
        quantity: order.quantity.toString(),
      };
    } catch (error) {
      console.error('Error creating order:', error);
      throw error;
    }
  }

  /**
   * Get all active orders for a user
   * @param {number} userId - User ID
   * @returns {Promise<Array>} List of active orders
   */
  async getUserOrders(userId) {
    try {
      if (!this.prisma) {
        throw new Error('Prisma client not initialized');
      }

      if (!this.prisma.pendingOrder) {
        throw new Error('PendingOrder model not available in Prisma. Did you run migration?');
      }

      const orders = await this.prisma.pendingOrder.findMany({
        where: {
          userId,
          status: 'ACTIVE',
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      return orders.map(order => {
        const rawTargetPrice = order.targetPrice ?? order.triggerPrice ?? null;
        return {
          ...order,
          condition: order.condition || (order.triggerPrice ? 'ABOVE' : undefined),
          targetPrice: rawTargetPrice ? rawTargetPrice.toString() : null,
          quantity: order.quantity ? order.quantity.toString() : null,
        };
      });
    } catch (error) {
      console.error('Error fetching user orders:', error.message);
      throw new Error(`Failed to fetch orders: ${error.message}`);
    }
  }

  /**
   * Cancel an order
   * @param {number} orderId - Order ID
   * @param {number} userId - User ID (for validation)
   * @returns {Promise<Object>} Cancelled order
   */
  async cancelOrder(orderId, userId) {
    try {
      const order = await this.prisma.pendingOrder.findUnique({
        where: { id: orderId },
      });

      if (!order) {
        throw new Error('Order not found');
      }

      if (order.userId !== userId) {
        throw new Error('Unauthorized');
      }

      if (order.status !== 'ACTIVE') {
        throw new Error('Order is not active');
      }

      const updatedOrder = await this.prisma.pendingOrder.update({
        where: { id: orderId },
        data: { status: 'CANCELLED' },
      });

      console.log(`✅ Order cancelled: ${updatedOrder.symbol} ${updatedOrder.tradeType}`);
      return {
        ...updatedOrder,
        targetPrice: updatedOrder.targetPrice ? updatedOrder.targetPrice.toString() : null,
        quantity: updatedOrder.quantity ? updatedOrder.quantity.toString() : null,
      };
    } catch (error) {
      console.error('Error cancelling order:', error);
      throw error;
    }
  }

  /**
   * Check and execute triggered orders
   * Called whenever price updates are received
   * @param {string} symbol - Crypto symbol
   * @param {number} currentPrice - Current price of the crypto
   * @returns {Promise<Array>} List of executed orders
   */
  async checkAndExecuteOrders(symbol, currentPrice) {
    try {
      const activeOrders = await this.prisma.pendingOrder.findMany({
        where: {
          symbol,
          status: 'ACTIVE',
        },
        orderBy: {
          createdAt: 'asc',
        },
      });

      if (activeOrders.length === 0) return [];

      const executedOrders = [];
      const currentPriceDecimal = new Decimal(currentPrice);

      for (const order of activeOrders) {
        // Backward compatibility: old rows may still have triggerPrice and no condition/targetPrice.
        // In that case, treat triggerPrice as targetPrice with default condition ABOVE.
        const resolvedCondition = order.condition || 'ABOVE';
        const rawTargetPrice =
          order.targetPrice ?? order.triggerPrice ?? null;

        if (rawTargetPrice == null) {
          console.warn(
            `⚠️  Skipping order without target/trigger price (id=${order.id}, symbol=${order.symbol})`
          );
          continue;
        }

        const targetPrice = new Decimal(rawTargetPrice.toString());

        // Condition check
        const conditionMatched =
          (resolvedCondition === 'ABOVE' && currentPriceDecimal.gte(targetPrice)) ||
          (resolvedCondition === 'BELOW' && currentPriceDecimal.lte(targetPrice));

        if (!conditionMatched) continue;

        try {
          // Mark FILLED first to avoid double execution on rapid ticks
          await this.prisma.pendingOrder.update({
            where: { id: order.id },
            data: { status: 'FILLED' },
          });

          await tradeService.executeTrade(
            order.userId,
            order.symbol,
            order.tradeType,
            new Decimal(order.quantity.toString()),
            new Decimal(currentPriceDecimal.toString())
          );

          executedOrders.push(order);
          console.log(
            `✅ Threshold-order executed (id=${order.id}): ${symbol} ${order.tradeType} ${resolvedCondition} ${targetPrice.toString()} (market=${currentPriceDecimal.toString()})`
          );
        } catch (error) {
          // If trade failed, revert status back to ACTIVE for retry
          await this.prisma.pendingOrder.update({
            where: { id: order.id },
            data: { status: 'ACTIVE' },
          });
          console.error(`Error executing order ${order.id}:`, error?.message || error);
        }
      }

      return executedOrders;
    } catch (error) {
      console.error('Error checking orders:', error);
      throw error;
    }
  }

  /**
   * Get order history for a user
   * @param {number} userId - User ID
   * @param {number} limit - Number of orders to return
   * @returns {Promise<Array>} List of orders (active and filled)
   */
  async getOrderHistory(userId, limit = 50) {
    try {
      const orders = await this.prisma.pendingOrder.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: limit,
      });

      return orders.map(order => {
        const rawTargetPrice = order.targetPrice ?? order.triggerPrice ?? null;
        return {
          ...order,
          condition: order.condition || (order.triggerPrice ? 'ABOVE' : undefined),
          targetPrice: rawTargetPrice ? rawTargetPrice.toString() : null,
          quantity: order.quantity ? order.quantity.toString() : null,
        };
      });
    } catch (error) {
      console.error('Error fetching order history:', error);
      throw error;
    }
  }

  /**
   * Update order (for modifying trigger price or quantity)
   * @param {number} orderId - Order ID
   * @param {number} userId - User ID (for validation)
   * @param {object} updates - Fields to update
   * @returns {Promise<Object>} Updated order
   */
  async updateOrder(orderId, userId, updates) {
    try {
      const order = await this.prisma.pendingOrder.findUnique({
        where: { id: orderId },
      });

      if (!order) {
        throw new Error('Order not found');
      }

      if (order.userId !== userId) {
        throw new Error('Unauthorized');
      }

      if (order.status !== 'ACTIVE') {
        throw new Error('Order is not active');
      }

      const updateData = {};
      if (updates.targetPrice !== undefined) {
        updateData.targetPrice = new Decimal(updates.targetPrice);
      }
      if (updates.triggerPrice !== undefined) {
        updateData.targetPrice = new Decimal(updates.triggerPrice);
      }
      if (updates.quantity !== undefined) {
        updateData.quantity = new Decimal(updates.quantity);
      }

      const updatedOrder = await this.prisma.pendingOrder.update({
        where: { id: orderId },
        data: updateData,
      });

      return {
        ...updatedOrder,
        targetPrice: updatedOrder.targetPrice ? updatedOrder.targetPrice.toString() : null,
        quantity: updatedOrder.quantity.toString(),
      };
    } catch (error) {
      console.error('Error updating order:', error);
      throw error;
    }
  }
}

export default OrderService;
