import Decimal from 'decimal.js';

/**
 * Validate if a value is a valid decimal number
 */
export const isValidDecimal = (value) => {
  try {
    new Decimal(value);
    return true;
  } catch {
    return false;
  }
};

/**
 * Format decimal to string with specified decimal places
 */
export const formatDecimal = (value, decimalPlaces = 2) => {
  const decimal = new Decimal(value);
  return decimal.toFixed(decimalPlaces);
};

/**
 * Calculate percentage change
 */
export const percentageChange = (oldValue, newValue) => {
  const old = new Decimal(oldValue);
  const neu = new Decimal(newValue);
  if (old.isZero()) return new Decimal(0);
  return neu.minus(old).dividedBy(old).times(100);
};

/**
 * Calculate profit/loss
 */
export const calculateProfitLoss = (entryPrice, exitPrice, quantity) => {
  const entry = new Decimal(entryPrice);
  const exit = new Decimal(exitPrice);
  const qty = new Decimal(quantity);
  return exit.minus(entry).times(qty);
};

/**
 * Calculate average price
 */
export const calculateAveragePrice = (
  currentQuantity,
  currentAvgPrice,
  newQuantity,
  newPrice
) => {
  const cQty = new Decimal(currentQuantity);
  const cAvg = new Decimal(currentAvgPrice);
  const nQty = new Decimal(newQuantity);
  const nPrice = new Decimal(newPrice);

  if (cQty.isZero()) {
    return nPrice.toString();
  }

  const totalCost = cQty.times(cAvg).plus(nQty.times(nPrice));
  const totalQuantity = cQty.plus(nQty);
  return totalCost.dividedBy(totalQuantity).toString();
};

/**
 * Validate order parameters
 */
export const validateOrderParams = (symbol, type, orderType, amount, price) => {
  if (!['BTC', 'ETH', 'SOL'].includes(symbol)) {
    throw new Error(`Invalid symbol: ${symbol}`);
  }

  if (!['BUY', 'SELL'].includes(type)) {
    throw new Error(`Invalid type: ${type}`);
  }

  if (!['MARKET', 'LIMIT'].includes(orderType)) {
    throw new Error(`Invalid orderType: ${orderType}`);
  }

  const amountDecimal = new Decimal(amount);
  if (amountDecimal.lte(0)) {
    throw new Error('Amount must be greater than 0');
  }

  if (orderType === 'LIMIT') {
    const priceDecimal = new Decimal(price);
    if (priceDecimal.lte(0)) {
      throw new Error('Price must be greater than 0');
    }
  }
};

/**
 * Calculate margin and leverage requirements
 */
export const calculateMarginRequirement = (position, leverage = 1) => {
  const pos = new Decimal(position);
  const lev = new Decimal(leverage);
  return pos.dividedBy(lev).toString();
};

/**
 * Check if order can be executed with given balance
 */
export const canExecuteOrder = (balance, orderCost) => {
  return new Decimal(balance).gte(new Decimal(orderCost));
};

/**
 * Get fee for order (placeholder)
 */
export const calculateOrderFee = (total, feePercentage = 0.001) => {
  const tot = new Decimal(total);
  const fee = new Decimal(feePercentage);
  return tot.times(fee).toString();
};

/**
 * Round to nearest significant figure
 */
export const roundToSignificantFigures = (value, figures = 8) => {
  if (new Decimal(value).isZero()) return '0';

  const dec = new Decimal(value).toExponential();
  const [mantissa, exponent] = dec.split('e');
  const exp = parseInt(exponent);
  const places = figures - 1 - exp;

  return new Decimal(value).toFixed(Math.max(0, places));
};

export default {
  isValidDecimal,
  formatDecimal,
  percentageChange,
  calculateProfitLoss,
  calculateAveragePrice,
  validateOrderParams,
  calculateMarginRequirement,
  canExecuteOrder,
  calculateOrderFee,
  roundToSignificantFigures,
};

