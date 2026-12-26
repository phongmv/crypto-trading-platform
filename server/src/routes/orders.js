/**
 * Order and account routes, mounted at /api. All of them require a JWT, and the user id
 * always comes from the token, never from the request.
 */
import { Router } from 'express';
import tradeService from '../services/tradeService.js';
import { verifyToken } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../middleware/validation.js';

/** Build the router around the OrderService instance created in server.js. */
export default function createOrderRoutes(orderService) {
  const router = Router();
  router.use(['/orders', '/account'], verifyToken);

  /** GET /api/account -> balance, available and locked funds, holdings, fee rate */
  router.get('/account', asyncHandler(async (req, res) => {
    res.json({ success: true, data: await tradeService.getAccount(parseInt(req.user.id)) });
  }));

  /**
   * POST /api/orders { symbol, side, type, quantity | quoteAmount, price?, stopPrice? }
   * -> 201 { order, fill } (fill is null while the order is waiting)
   */
  router.post('/orders', asyncHandler(async (req, res) => {
    const { symbol, side, type, quantity, quoteAmount, price, stopPrice } = req.body;
    const result = await orderService.placeOrder(parseInt(req.user.id), {
      symbol, side, type, quantity, quoteAmount, price, stopPrice,
    });
    res.status(201).json({ success: true, data: result });
  }));

  /** GET /api/orders?status=open|history&limit=100 */
  router.get('/orders', asyncHandler(async (req, res) => {
    const status = req.query.status === 'history' ? 'history' : 'open';
    const limit = req.query.limit ? parseInt(req.query.limit) : 100;
    res.json({ success: true, data: await orderService.getOrders(parseInt(req.user.id), status, limit) });
  }));

  /** POST /api/orders/cancel-all?symbol=BTC -> { cancelled } (all coins when symbol is omitted) */
  router.post('/orders/cancel-all', asyncHandler(async (req, res) => {
    const symbol = req.query.symbol || req.body?.symbol;
    const cancelled = await orderService.cancelAll(parseInt(req.user.id), symbol ? String(symbol) : undefined);
    res.json({ success: true, data: { cancelled: cancelled.length } });
  }));

  /** PUT /api/orders/:orderId { price?, quantity? } - edit an ACTIVE order */
  router.put('/orders/:orderId', asyncHandler(async (req, res) => {
    const { price, quantity } = req.body;
    const order = await orderService.updateOrder(parseInt(req.params.orderId), parseInt(req.user.id), { price, quantity });
    res.json({ success: true, data: order });
  }));

  /** POST /api/orders/:orderId/cancel - cancel an ACTIVE order and release its funds */
  router.post('/orders/:orderId/cancel', asyncHandler(async (req, res) => {
    const order = await orderService.cancelOrder(parseInt(req.params.orderId), parseInt(req.user.id));
    res.json({ success: true, data: order });
  }));

  return router;
}
