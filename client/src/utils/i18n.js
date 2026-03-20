// Simple i18n helper (no external deps)

export const SUPPORTED_LANGS = ['en', 'vi'];

export function getInitialLang() {
  const stored = localStorage.getItem('lang');
  if (stored && SUPPORTED_LANGS.includes(stored)) return stored;

  const browser = (navigator.language || 'en').toLowerCase();
  if (browser.startsWith('vi')) return 'vi';
  return 'en';
}

export function setLang(lang) {
  if (!SUPPORTED_LANGS.includes(lang)) return;
  localStorage.setItem('lang', lang);
}

export const dict = {
  en: {
    portfolioHealthTitle: 'Portfolio Health',
    portfolioHealthSubtitle: 'AI-powered portfolio risk check',
    checkNow: 'Check now',
    analyzing: 'Analyzing...',
    errorPrefix: 'Error',
    howToFix: 'How to fix',
    apiConfigErrorTitle: 'API Configuration Error',
    apiConfigGroqKey: 'Please set your GROQ_API_KEY in server/.env file.',
    apiConfigGroqLink: 'Get it from: https://console.groq.com/keys',
    fixStep1: 'Visit: https://console.groq.com/keys',
    fixStep2: 'Create a new API key',
    fixStep3: 'Copy the API key',
    fixStep4: 'Set GROQ_API_KEY in server/.env',
    fixStep5: 'Restart the backend server',
    portfolioValue: 'Portfolio value',
    marketTrend: 'Market trend',
    assetAllocation: 'Asset allocation',
    maxConcentration: 'Max concentration',
    numberOfAssets: 'Number of assets',
    cachedFor5m: 'Cached for 5 minutes',
    emptyStateTitle: 'Click "Check now" to analyze your portfolio',
    emptyStateHint: 'Get a quick AI risk summary',
    emptyPortfolioTip: 'Tip: Place your first trade to build a portfolio, then run this health check again.',
  },
  vi: {
    portfolioHealthTitle: 'Sức khỏe danh mục',
    portfolioHealthSubtitle: 'Kiểm tra rủi ro danh mục bằng AI',
    checkNow: 'Kiểm tra ngay',
    analyzing: 'Đang phân tích...',
    errorPrefix: 'Lỗi',
    howToFix: 'Cách khắc phục',
    apiConfigErrorTitle: 'Lỗi cấu hình API',
    apiConfigGroqKey: 'Hãy đặt GROQ_API_KEY trong file server/.env.',
    apiConfigGroqLink: 'Lấy key tại: https://console.groq.com/keys',
    fixStep1: 'Truy cập: https://console.groq.com/keys',
    fixStep2: 'Tạo API Key mới',
    fixStep3: 'Sao chép API Key',
    fixStep4: 'Cập nhật GROQ_API_KEY trong server/.env',
    fixStep5: 'Khởi động lại backend server',
    portfolioValue: 'Giá trị danh mục',
    marketTrend: 'Xu hướng thị trường',
    assetAllocation: 'Phân bổ tài sản',
    maxConcentration: 'Tập trung cao nhất',
    numberOfAssets: 'Số loại tài sản',
    cachedFor5m: 'Cache trong 5 phút',
    emptyStateTitle: 'Nhấn "Kiểm tra ngay" để phân tích danh mục',
    emptyStateHint: 'Nhận tóm tắt rủi ro nhanh từ AI',
    emptyPortfolioTip: 'Gợi ý: Hãy thực hiện giao dịch đầu tiên để tạo danh mục, rồi kiểm tra lại sức khỏe danh mục.',
  },
};

export function t(lang, key) {
  return dict[lang]?.[key] ?? dict.en[key] ?? key;
}

