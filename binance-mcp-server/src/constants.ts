// Binance API constants and configuration

export const BINANCE_BASE_URL = "https://api.binance.com";
export const BINANCE_DATA_URL = "https://data-api.binance.vision";

// Character limit for responses to prevent context overflow
export const CHARACTER_LIMIT = 50000;

// Default pagination limits
export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 1000;

// Timeframe constants for candlestick data
export const VALID_INTERVALS = [
  "1s", "1m", "3m", "5m", "15m", "30m",
  "1h", "2h", "4h", "6h", "8h", "12h",
  "1d", "3d", "1w", "1M"
] as const;

export type Interval = typeof VALID_INTERVALS[number];

// Response format enum
export enum ResponseFormat {
  JSON = "json",
  MARKDOWN = "markdown"
}
