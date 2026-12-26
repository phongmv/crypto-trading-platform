/**
 * Crypto Currency Icons
 * Provides SVG icons for supported cryptocurrencies
 */

/** BTC icon. */
export const CryptoBTCIcon = ({ size = 24, className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width={size}
    height={size}
    className={className}
    fill="currentColor"
  >
    <circle cx="12" cy="12" r="11" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.3" />
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2m0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8m2.5-7.5h-2v2h2v-2m0-4h-2v2h2v-2m-3 6h2v-2h-2v2m2-4h-2v2h2v-2m2 2h2v-2h-2v2z" />
    <text x="12" y="14" textAnchor="middle" fontSize="10" fontWeight="bold" fill="currentColor">
      ₿
    </text>
  </svg>
);

/** ETH icon. */
export const CryptoETHIcon = ({ size = 24, className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width={size}
    height={size}
    className={className}
    fill="currentColor"
  >
    <circle cx="12" cy="12" r="11" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.3" />
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2m0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" />
    <path d="M12 5l4 6-4 3-4-3 4-6m0 10l4-3v5l-4 2-4-2v-5l4 3z" />
  </svg>
);

/** SOL icon. */
export const CryptoSOLIcon = ({ size = 24, className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width={size}
    height={size}
    className={className}
    fill="currentColor"
  >
    <circle cx="12" cy="12" r="11" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.3" />
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2m0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" />
    <path d="M7.5 10h9v1.5h-9V10m0 3h9v1.5h-9V13m0 3h9v1.5h-9V16" />
  </svg>
);

/** XRP icon. */
export const CryptoXRPIcon = ({ size = 24, className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width={size}
    height={size}
    className={className}
    fill="currentColor"
  >
    <circle cx="12" cy="12" r="11" fill="currentColor" opacity="0.1" stroke="currentColor" strokeWidth="0.5" />
    <text x="12" y="15" textAnchor="middle" fontSize="12" fontWeight="bold" fill="currentColor">
      XRP
    </text>
  </svg>
);

/** ADA icon. */
export const CryptoADAIcon = ({ size = 24, className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width={size}
    height={size}
    className={className}
    fill="currentColor"
  >
    <circle cx="12" cy="12" r="11" fill="currentColor" opacity="0.1" stroke="currentColor" strokeWidth="0.5" />
    <polygon points="12,6 18,18 6,18" fill="currentColor" />
  </svg>
);

/** DOGE icon. */
export const CryptoDOGEIcon = ({ size = 24, className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width={size}
    height={size}
    className={className}
    fill="currentColor"
  >
    <circle cx="12" cy="12" r="11" fill="currentColor" opacity="0.1" stroke="currentColor" strokeWidth="0.5" />
    <circle cx="10" cy="10" r="1.5" fill="currentColor" />
    <circle cx="14" cy="10" r="1.5" fill="currentColor" />
    <path d="M9 14 Q 12 16 15 14" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
  </svg>
);

/** MATIC icon. */
export const CryptoMATICIcon = ({ size = 24, className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width={size}
    height={size}
    className={className}
    fill="currentColor"
  >
    <circle cx="12" cy="12" r="11" fill="currentColor" opacity="0.1" stroke="currentColor" strokeWidth="0.5" />
    <path d="M12 6 L18 10 L18 14 L12 18 L6 14 L6 10 Z" fill="none" stroke="currentColor" strokeWidth="1.2" />
    <circle cx="12" cy="12" r="2" fill="currentColor" />
  </svg>
);

/** LINK icon. */
export const CryptoLINKIcon = ({ size = 24, className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width={size}
    height={size}
    className={className}
    fill="currentColor"
  >
    <circle cx="12" cy="12" r="11" fill="currentColor" opacity="0.1" stroke="currentColor" strokeWidth="0.5" />
    <g transform="translate(12, 12)">
      <circle cx="-4" cy="0" r="2" fill="currentColor" />
      <circle cx="4" cy="0" r="2" fill="currentColor" />
      <line x1="-2" y1="0" x2="2" y2="0" stroke="currentColor" strokeWidth="1.5" />
      <line x1="-2" y1="0" x2="0" y2="3" stroke="currentColor" strokeWidth="1.5" />
      <line x1="2" y1="0" x2="0" y2="3" stroke="currentColor" strokeWidth="1.5" />
    </g>
  </svg>
);

/**
 * Get crypto icon component by symbol
 * @param {string} symbol - Cryptocurrency symbol (BTC, ETH, SOL, XRP, ADA, DOGE, MATIC, LINK)
 * @param {number} size - Icon size in pixels
 * @param {string} className - Additional CSS classes
 * @returns {JSX.Element} Icon component
 */
export const getCryptoIcon = (symbol, size = 24, className = '') => {
  const iconProps = { size, className };

  switch (symbol?.toUpperCase()) {
    case 'BTC':
      return <CryptoBTCIcon {...iconProps} />;
    case 'ETH':
      return <CryptoETHIcon {...iconProps} />;
    case 'SOL':
      return <CryptoSOLIcon {...iconProps} />;
    case 'XRP':
      return <CryptoXRPIcon {...iconProps} />;
    case 'ADA':
      return <CryptoADAIcon {...iconProps} />;
    case 'DOGE':
      return <CryptoDOGEIcon {...iconProps} />;
    case 'MATIC':
      return <CryptoMATICIcon {...iconProps} />;
    case 'LINK':
      return <CryptoLINKIcon {...iconProps} />;
    default:
      // Fallback: return a generic circle with first letter
      return (
        <div
          className={`w-${size / 4} h-${size / 4} rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 font-bold text-sm ${className}`}
        >
          {symbol?.charAt(0)}
        </div>
      );
  }
};

/**
 * Get crypto color by symbol for UI consistency
 * @param {string} symbol - Cryptocurrency symbol
 * @returns {string} Color class name
 */
export const getCryptoColor = (symbol) => {
  switch (symbol?.toUpperCase()) {
    case 'BTC':
      return 'text-orange-400'; // Bitcoin orange
    case 'ETH':
      return 'text-purple-400'; // Ethereum purple
    case 'SOL':
      return 'text-green-400'; // Solana green
    case 'XRP':
      return 'text-blue-400'; // XRP blue
    case 'ADA':
      return 'text-cyan-400'; // Cardano cyan
    case 'DOGE':
      return 'text-yellow-400'; // Dogecoin yellow
    case 'MATIC':
      return 'text-pink-400'; // Polygon pink
    case 'LINK':
      return 'text-sky-400'; // Chainlink sky
    default:
      return 'text-blue-400';
  }
};

/**
 * Get crypto background color by symbol
 * @param {string} symbol - Cryptocurrency symbol
 * @returns {string} Background color class name
 */
export const getCryptoBgColor = (symbol) => {
  switch (symbol?.toUpperCase()) {
    case 'BTC':
      return 'bg-orange-500/20'; // Bitcoin
    case 'ETH':
      return 'bg-purple-500/20'; // Ethereum
    case 'SOL':
      return 'bg-green-500/20'; // Solana
    case 'XRP':
      return 'bg-blue-500/20'; // XRP
    case 'ADA':
      return 'bg-cyan-500/20'; // Cardano
    case 'DOGE':
      return 'bg-yellow-500/20'; // Dogecoin
    case 'MATIC':
      return 'bg-pink-500/20'; // Polygon
    case 'LINK':
      return 'bg-sky-500/20'; // Chainlink
    default:
      return 'bg-blue-500/20';
  }
};

