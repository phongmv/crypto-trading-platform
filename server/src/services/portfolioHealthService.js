import { PrismaClient } from '@prisma/client';
import Decimal from 'decimal.js';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

class PortfolioHealthService {
  constructor() {
    // Groq API key
    this.groqApiKey = process.env.GROQ_API_KEY;
    if (!this.groqApiKey) {
      console.warn('⚠️  GROQ_API_KEY not set in server/.env file');
    }

    // Default Groq model (can override via env)
    this.groqModel = process.env.GROQ_MODEL || 'llama-3.1-8b-instant';

    this.healthCache = new Map(); // In-memory cache for 5 minutes
    this.CACHE_TTL = 5 * 60 * 1000; // 5 minutes in milliseconds
  }

  /**
   * Get the portfolio health check with AI analysis
   * Input: userId, current prices
   * Output: portfolio allocation percentages + AI risk assessment
   */
  async getPortfolioHealth(userId, currentPrices, options = {}) {
    const lang = options?.lang === 'vi' ? 'vi' : 'en';
    const cacheKey = `${userId}:${lang}`;

    // Check cache first
    const cached = this.getFromCache(cacheKey);
    if (cached) {
      console.log('📦 Portfolio health loaded from cache for user:', userId, 'lang:', lang);
      return cached;
    }

    try {
      // Step 1: Fetch user portfolio
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { Portfolio: true },
      });

      if (!user) {
        throw new Error('User not found');
      }

      // Step 2: Calculate portfolio allocation
      const portfolioData = this.calculatePortfolioAllocation(user.Portfolio, currentPrices);

      // Empty portfolio: return a friendly response without calling AI
      if (!user.Portfolio || user.Portfolio.length === 0) {
        const emptyText = lang === 'vi'
          ? 'Danh mục của bạn đang trống. Hãy thực hiện giao dịch đầu tiên (bạn có $10,000 tiền ảo) rồi quay lại để kiểm tra sức khỏe danh mục.'
          : 'Your portfolio is empty. Place your first trade (you have a $10,000 virtual balance) and come back for a health check.';

        const result = {
          userId,
          portfolioAllocation: {},
          totalValue: '0',
          marketTrend: this.determineMarketTrend(currentPrices),
          aiAnalysis: {
            text: emptyText,
            maxConcentration: 0,
            holdingCount: 0,
            isEmptyPortfolio: true,
          },
          timestamp: new Date().toISOString(),
        };

        // Cache the result (still respect TTL so users don't spam checks)
        this.saveToCache(cacheKey, result);
        return result;
      }

      // Step 3: Determine market trend (simplified - you can enhance this)
      const marketTrend = this.determineMarketTrend(currentPrices);

      // Step 4: Call Groq AI for risk assessment
      const aiAnalysis = await this.getAIRiskAssessment(portfolioData, marketTrend, { lang });

      // Step 5: Prepare response
      const result = {
        userId,
        portfolioAllocation: portfolioData.allocation,
        totalValue: portfolioData.totalValue,
        marketTrend,
        aiAnalysis,
        timestamp: new Date().toISOString(),
      };

      // Cache the result
      this.saveToCache(cacheKey, result);

      return result;
    } catch (error) {
      console.error('Error in getPortfolioHealth:', error);
      throw error;
    }
  }

  /**
   * Calculate portfolio allocation percentages
   * Returns allocation map and total portfolio value
   */
  calculatePortfolioAllocation(holdings, currentPrices) {
    const allocation = {};
    let totalValue = new Decimal('0');

    // Calculate total portfolio value in USDT
    holdings.forEach((holding) => {
      const quantity = new Decimal(holding.quantity.toString());
      const price = new Decimal(currentPrices[holding.symbol] || '0');
      const holdingValue = quantity.times(price);
      totalValue = totalValue.plus(holdingValue);

      allocation[holding.symbol] = {
        quantity: quantity.toString(),
        currentPrice: price.toString(),
        value: holdingValue.toString(),
      };
    });

    // Calculate percentages
    const percentages = {};
    Object.entries(allocation).forEach(([symbol, data]) => {
      if (totalValue.gt(0)) {
        const percentage = new Decimal(data.value).div(totalValue).times(100);
        percentages[symbol] = parseFloat(percentage.toFixed(2));
      } else {
        percentages[symbol] = 0;
      }
    });

    return {
      allocation: percentages,
      totalValue: totalValue.toString(),
      holdingsCount: holdings.length,
    };
  }

  /**
   * Determine market trend based on current prices
   * Simplified: compares with a baseline (can be enhanced with historical data)
   */
  determineMarketTrend(currentPrices) {
    // This is a simplified version
    // In production, you'd compare with historical prices
    const avgPrice = Object.values(currentPrices).reduce((a, b) => a + b, 0) / Object.keys(currentPrices).length;

    // If prices are above a threshold, consider it bullish
    const bullishCount = Object.values(currentPrices).filter(p => p > avgPrice).length;

    if (bullishCount > Object.keys(currentPrices).length / 2) {
      return 'Bullish';
    } else {
      return 'Bearish';
    }
  }

  /**
   * Get AI risk assessment from Groq
   * Sends preprocessed portfolio data to avoid token waste
   */
  async getAIRiskAssessment(portfolioData, marketTrend, options = {}) {
    const lang = options?.lang === 'vi' ? 'vi' : 'en';

    try {
      // Prepare concise data for AI
      const entries = Object.entries(portfolioData.allocation);
      const topHoldings = entries
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([symbol, percentage]) => `${symbol}: ${percentage}%`)
        .join(', ');

      const maxConcentration = entries.length > 0 ? Math.max(...entries.map(([, pct]) => pct)) : 0;
      const holdingCount = portfolioData.holdingsCount;

      const system = lang === 'vi'
        ? 'Bạn là chuyên gia tư vấn rủi ro crypto. Phân tích % phân bổ danh mục và xu hướng thị trường. Trả về 1 câu duy nhất bằng tiếng Việt: nêu mức rủi ro, rồi đưa ra 1 lời khuyên hành động cụ thể. Ngắn gọn, hài hước tinh tế, chuyên nghiệp.'
        : 'You are a professional Crypto Risk Advisor. Analyze the user\'s portfolio allocation percentages and the market trend. Return ONE impactful sentence in English: first state the risk level, then give ONE specific action-oriented advice. Be concise, witty, and professional.';

      const user = lang === 'vi'
        ? `Phân bổ danh mục: ${topHoldings}\nTập trung cao nhất: ${maxConcentration.toFixed(1)}%\nSố loại tài sản: ${holdingCount}\nXu hướng thị trường: ${marketTrend}`
        : `Portfolio allocation: ${topHoldings}\nMax concentration: ${maxConcentration.toFixed(1)}%\nNumber of holdings: ${holdingCount}\nMarket trend: ${marketTrend}`;

      const text = await this.callGroqChat({ system, user });

      return {
        text,
        maxConcentration: parseFloat(maxConcentration.toFixed(2)),
        holdingCount,
      };
    } catch (error) {
      console.error('Error calling Groq API:', error);

      if (!this.groqApiKey) {
        throw new Error('GROQ_API_KEY_MISSING: Please set GROQ_API_KEY in server/.env');
      }

      throw new Error(`Failed to get AI assessment: ${error.message}`);
    }
  }

  /**
   * Call Groq Chat Completions API.
   * Docs: https://console.groq.com/docs
   */
  async callGroqChat({ system, user }) {
    if (!this.groqApiKey) {
      throw new Error('GROQ_API_KEY_MISSING');
    }

    const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.groqApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.groqModel,
        temperature: 0.6,
        max_tokens: 80,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
    });

    if (!resp.ok) {
      const bodyText = await resp.text().catch(() => '');
      throw new Error(`Groq API error ${resp.status}: ${bodyText}`);
    }

    const data = await resp.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('Groq API returned an empty response');
    }

    return String(content).trim();
  }

  /**
   * Cache management - Save to cache
   */
  saveToCache(cacheKey, data) {
    this.healthCache.set(cacheKey, {
      data,
      timestamp: Date.now(),
    });

    // Set timeout to clear cache after TTL
    setTimeout(() => {
      this.healthCache.delete(cacheKey);
      console.log('🗑️  Cache expired for key:', cacheKey);
    }, this.CACHE_TTL);
  }

  /**
   * Cache management - Get from cache
   */
  getFromCache(cacheKey) {
    const cached = this.healthCache.get(cacheKey);

    if (!cached) return null;

    const now = Date.now();
    const age = now - cached.timestamp;

    if (age > this.CACHE_TTL) {
      this.healthCache.delete(cacheKey);
      return null;
    }

    return cached.data;
  }

  /**
   * Clear cache for a specific user (useful when portfolio changes)
   */
  clearCache(userId) {
    // Clear all cached languages for this user
    this.healthCache.delete(`${userId}:en`);
    this.healthCache.delete(`${userId}:vi`);
    console.log('🧹 Cache cleared for user:', userId);
  }

  /**
   * Invalidate cache for all users (on major system changes)
   */
  clearAllCache() {
    this.healthCache.clear();
    console.log('🧹 All cache cleared');
  }
}

export default new PortfolioHealthService();
