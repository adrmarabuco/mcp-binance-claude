// Market data tools for Binance MCP server

import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { BinanceClient } from "../services/binance-client.js";
import { ResponseFormat, VALID_INTERVALS, CHARACTER_LIMIT } from "../constants.js";
import type { Ticker24hr, OrderBook, Trade, Kline } from "../types.js";

// Shared schemas
const SymbolSchema = z.string()
  .min(1)
  .max(20)
  .toUpperCase()
  .describe("Trading pair symbol (e.g., BTCUSDT, ETHUSDT)");

const ResponseFormatSchema = z.nativeEnum(ResponseFormat)
  .default(ResponseFormat.MARKDOWN)
  .describe("Output format: 'markdown' for human-readable or 'json' for machine-readable");

/**
 * Register market data tools with the MCP server
 */
export function registerMarketDataTools(server: McpServer, client: BinanceClient): void {
  
  // Get current price for a symbol
  server.registerTool(
    "binance_get_price",
    {
      title: "Get Current Price",
      description: `Get the current price for a trading pair on Binance.

This tool retrieves the latest price for a specific cryptocurrency trading pair (e.g., BTCUSDT, ETHUSDT). It provides real-time market price information.

Args:
  - symbol (string): Trading pair symbol in uppercase (e.g., BTCUSDT, ETHUSDT)
  - response_format ('markdown' | 'json'): Output format (default: 'markdown')

Returns:
  For JSON format:
  {
    "symbol": string,     // Trading pair (e.g., "BTCUSDT")
    "price": string       // Current price (e.g., "43250.50")
  }

Examples:
  - Use when: "What's the current price of Bitcoin?" -> params with symbol="BTCUSDT"
  - Use when: "Get ETH price in USDT" -> params with symbol="ETHUSDT"
  - Don't use when: You need historical prices (use binance_get_klines instead)

Error Handling:
  - Returns "Error: Invalid symbol" if trading pair doesn't exist
  - Returns "Error: API Error" for connection issues`,
      inputSchema: z.object({
        symbol: SymbolSchema,
        response_format: ResponseFormatSchema
      }).strict(),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true
      }
    },
    async (params) => {
      try {
        const data = await client.request<{ symbol: string; price: string }>(
          "/api/v3/ticker/price",
          { symbol: params.symbol },
          false,
          true
        );

        const output = {
          symbol: data.symbol,
          price: data.price
        };

        if (params.response_format === ResponseFormat.JSON) {
          return {
            content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
            structuredContent: output
          };
        }

        const text = `# Current Price: ${data.symbol}\n\n**Price:** $${parseFloat(data.price).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 8 })}`;
        return { content: [{ type: "text", text }] };
      } catch (error) {
        return {
          isError: true,
          content: [{
            type: "text",
            text: `Error getting price: ${error instanceof Error ? error.message : String(error)}`
          }]
        };
      }
    }
  );

  // Get 24hr ticker statistics
  server.registerTool(
    "binance_get_ticker_24hr",
    {
      title: "Get 24hr Ticker Statistics",
      description: `Get 24-hour price change statistics for a trading pair.

This tool retrieves comprehensive 24-hour trading statistics including price changes, volume, high/low prices, and more. Essential for market analysis and trend identification.

Args:
  - symbol (string): Trading pair symbol in uppercase (e.g., BTCUSDT, ETHUSDT)
  - response_format ('markdown' | 'json'): Output format (default: 'markdown')

Returns:
  For JSON format:
  {
    "symbol": string,              // Trading pair
    "priceChange": string,         // Absolute price change
    "priceChangePercent": string,  // Percentage change
    "lastPrice": string,           // Latest price
    "highPrice": string,           // 24h high
    "lowPrice": string,            // 24h low
    "volume": string,              // 24h volume in base asset
    "quoteVolume": string,         // 24h volume in quote asset
    "openPrice": string,           // Price 24h ago
    "bidPrice": string,            // Current highest bid
    "askPrice": string,            // Current lowest ask
    "openTime": number,            // Opening time (ms)
    "closeTime": number,           // Closing time (ms)
    "count": number                // Number of trades
  }

Examples:
  - Use when: "Show me Bitcoin's 24hr stats" -> params with symbol="BTCUSDT"
  - Use when: "What's ETH performance today?" -> params with symbol="ETHUSDT"

Error Handling:
  - Returns "Error: Invalid symbol" if trading pair doesn't exist`,
      inputSchema: z.object({
        symbol: SymbolSchema,
        response_format: ResponseFormatSchema
      }).strict(),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true
      }
    },
    async (params) => {
      try {
        const data = await client.request<Ticker24hr>(
          "/api/v3/ticker/24hr",
          { symbol: params.symbol },
          false,
          true
        );

        if (params.response_format === ResponseFormat.JSON) {
          return {
            content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
            structuredContent: data
          };
        }

        const priceChange = parseFloat(data.priceChange);
        const priceChangePercent = parseFloat(data.priceChangePercent);
        const changeSign = priceChange >= 0 ? "+" : "";

        const text = `# 24hr Statistics: ${data.symbol}

**Current Price:** $${parseFloat(data.lastPrice).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 8 })}
**24h Change:** ${changeSign}$${Math.abs(priceChange).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 8 })} (${changeSign}${priceChangePercent.toFixed(2)}%)

**High:** $${parseFloat(data.highPrice).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 8 })}
**Low:** $${parseFloat(data.lowPrice).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 8 })}
**Open:** $${parseFloat(data.openPrice).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 8 })}

**Volume (24h):** ${parseFloat(data.volume).toLocaleString('en-US', { maximumFractionDigits: 2 })} ${data.symbol.replace('USDT', '').replace('BTC', '')}
**Quote Volume (24h):** $${parseFloat(data.quoteVolume).toLocaleString('en-US', { maximumFractionDigits: 2 })}

**Bid:** $${parseFloat(data.bidPrice).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 8 })}
**Ask:** $${parseFloat(data.askPrice).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 8 })}

**Trades:** ${data.count.toLocaleString('en-US')}`;

        return { content: [{ type: "text", text }] };
      } catch (error) {
        return {
          isError: true,
          content: [{
            type: "text",
            text: `Error getting 24hr ticker: ${error instanceof Error ? error.message : String(error)}`
          }]
        };
      }
    }
  );

  // Get order book depth
  server.registerTool(
    "binance_get_order_book",
    {
      title: "Get Order Book Depth",
      description: `Get current order book (bids and asks) for a trading pair.

This tool retrieves the current limit order book showing buy (bid) and sell (ask) orders at different price levels. Essential for understanding market depth and liquidity.

Args:
  - symbol (string): Trading pair symbol in uppercase (e.g., BTCUSDT, ETHUSDT)
  - limit (number): Number of levels to return per side (default: 20, max: 5000)
  - response_format ('markdown' | 'json'): Output format (default: 'markdown')

Returns:
  For JSON format:
  {
    "lastUpdateId": number,  // Order book update ID
    "bids": [                // Buy orders [price, quantity]
      ["43250.50", "1.523"],
      ["43250.00", "0.850"],
      ...
    ],
    "asks": [                // Sell orders [price, quantity]
      ["43251.00", "2.105"],
      ["43251.50", "1.200"],
      ...
    ]
  }

Examples:
  - Use when: "Show me Bitcoin order book" -> params with symbol="BTCUSDT"
  - Use when: "Get top 10 bids and asks for ETH" -> params with symbol="ETHUSDT", limit=10

Error Handling:
  - Returns "Error: Invalid symbol" if trading pair doesn't exist
  - Returns "Error: Limit must be between 1 and 5000" for invalid limit`,
      inputSchema: z.object({
        symbol: SymbolSchema,
        limit: z.number().int().min(1).max(5000).default(20).describe("Number of price levels per side"),
        response_format: ResponseFormatSchema
      }).strict(),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true
      }
    },
    async (params) => {
      try {
        const data = await client.request<OrderBook>(
          "/api/v3/depth",
          { symbol: params.symbol, limit: params.limit },
          false,
          true
        );

        if (params.response_format === ResponseFormat.JSON) {
          return {
            content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
            structuredContent: data
          };
        }

        let text = `# Order Book: ${params.symbol}\n\n`;
        text += `**Last Update ID:** ${data.lastUpdateId}\n\n`;
        
        text += `## Top ${Math.min(params.limit, data.asks.length)} Asks (Sell Orders)\n\n`;
        for (let i = Math.min(10, data.asks.length) - 1; i >= 0; i--) {
          const [price, qty] = data.asks[i];
          text += `**$${parseFloat(price).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 8 })}** - ${parseFloat(qty).toFixed(8)}\n`;
        }

        text += `\n---\n\n## Top ${Math.min(params.limit, data.bids.length)} Bids (Buy Orders)\n\n`;
        for (let i = 0; i < Math.min(10, data.bids.length); i++) {
          const [price, qty] = data.bids[i];
          text += `**$${parseFloat(price).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 8 })}** - ${parseFloat(qty).toFixed(8)}\n`;
        }

        if (text.length > CHARACTER_LIMIT) {
          text = text.substring(0, CHARACTER_LIMIT) + "\n\n[Response truncated - use smaller limit or JSON format for full data]";
        }

        return { content: [{ type: "text", text }] };
      } catch (error) {
        return {
          isError: true,
          content: [{
            type: "text",
            text: `Error getting order book: ${error instanceof Error ? error.message : String(error)}`
          }]
        };
      }
    }
  );

  // Get recent trades
  server.registerTool(
    "binance_get_recent_trades",
    {
      title: "Get Recent Trades",
      description: `Get recent trades for a trading pair.

This tool retrieves the most recent executed trades on Binance for a specific trading pair. Useful for analyzing recent market activity and order flow.

Args:
  - symbol (string): Trading pair symbol in uppercase (e.g., BTCUSDT, ETHUSDT)
  - limit (number): Number of trades to return (default: 100, max: 1000)
  - response_format ('markdown' | 'json'): Output format (default: 'markdown')

Returns:
  For JSON format: Array of trade objects
  [
    {
      "id": number,           // Trade ID
      "price": string,        // Trade price
      "qty": string,          // Quantity traded
      "quoteQty": string,     // Quote asset quantity
      "time": number,         // Trade time (ms)
      "isBuyerMaker": boolean // True if buyer was maker
    },
    ...
  ]

Examples:
  - Use when: "Show me recent Bitcoin trades" -> params with symbol="BTCUSDT"
  - Use when: "Get last 50 trades for ETH" -> params with symbol="ETHUSDT", limit=50

Error Handling:
  - Returns "Error: Invalid symbol" if trading pair doesn't exist`,
      inputSchema: z.object({
        symbol: SymbolSchema,
        limit: z.number().int().min(1).max(1000).default(100).describe("Number of trades to return"),
        response_format: ResponseFormatSchema
      }).strict(),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true
      }
    },
    async (params) => {
      try {
        const trades = await client.request<Trade[]>(
          "/api/v3/trades",
          { symbol: params.symbol, limit: params.limit },
          false,
          true
        );

        if (params.response_format === ResponseFormat.JSON) {
          return {
            content: [{ type: "text", text: JSON.stringify(trades, null, 2) }],
            structuredContent: trades
          };
        }

        let text = `# Recent Trades: ${params.symbol}\n\n`;
        text += `Showing ${trades.length} most recent trades\n\n`;

        for (const trade of trades.slice(0, 20)) {
          const date = new Date(trade.time);
          const side = trade.isBuyerMaker ? "SELL" : "BUY";
          text += `**${date.toISOString()}** | ${side} | Price: $${parseFloat(trade.price).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 8 })} | Qty: ${parseFloat(trade.qty).toFixed(8)}\n`;
        }

        if (trades.length > 20) {
          text += `\n... and ${trades.length - 20} more trades (use JSON format for full data)`;
        }

        return { content: [{ type: "text", text }] };
      } catch (error) {
        return {
          isError: true,
          content: [{
            type: "text",
            text: `Error getting recent trades: ${error instanceof Error ? error.message : String(error)}`
          }]
        };
      }
    }
  );

  // Get candlestick/kline data
  server.registerTool(
    "binance_get_klines",
    {
      title: "Get Candlestick (Kline) Data",
      description: `Get historical candlestick/kline data for technical analysis.

This tool retrieves OHLCV (Open, High, Low, Close, Volume) candlestick data at various timeframes. Essential for backtesting, technical analysis, and strategy development.

Args:
  - symbol (string): Trading pair symbol in uppercase (e.g., BTCUSDT, ETHUSDT)
  - interval (string): Timeframe (1s, 1m, 3m, 5m, 15m, 30m, 1h, 2h, 4h, 6h, 8h, 12h, 1d, 3d, 1w, 1M)
  - limit (number): Number of candles to return (default: 100, max: 1000)
  - start_time (number, optional): Start time in milliseconds
  - end_time (number, optional): End time in milliseconds
  - response_format ('markdown' | 'json'): Output format (default: 'markdown')

Returns:
  For JSON format: Array of kline objects
  [
    {
      "openTime": number,        // Candle open time (ms)
      "open": string,            // Open price
      "high": string,            // High price
      "low": string,             // Low price
      "close": string,           // Close price
      "volume": string,          // Volume
      "closeTime": number,       // Candle close time (ms)
      "quoteAssetVolume": string,
      "numberOfTrades": number,
      "takerBuyBaseAssetVolume": string,
      "takerBuyQuoteAssetVolume": string
    },
    ...
  ]

Examples:
  - Use when: "Get hourly Bitcoin candles" -> params with symbol="BTCUSDT", interval="1h"
  - Use when: "Show me last 50 5-minute candles for ETH" -> params with symbol="ETHUSDT", interval="5m", limit=50
  - Use when: Backtesting a strategy on historical data

Error Handling:
  - Returns "Error: Invalid interval" if timeframe not supported
  - Returns "Error: Invalid symbol" if trading pair doesn't exist`,
      inputSchema: z.object({
        symbol: SymbolSchema,
        interval: z.enum(VALID_INTERVALS as unknown as readonly [string, ...string[]]).describe("Candlestick timeframe"),
        limit: z.number().int().min(1).max(1000).default(100).describe("Number of candles"),
        start_time: z.number().int().optional().describe("Start time in milliseconds"),
        end_time: z.number().int().optional().describe("End time in milliseconds"),
        response_format: ResponseFormatSchema
      }).strict(),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true
      }
    },
    async (params) => {
      try {
        const queryParams: Record<string, unknown> = {
          symbol: params.symbol,
          interval: params.interval,
          limit: params.limit
        };

        if (params.start_time) queryParams.startTime = params.start_time;
        if (params.end_time) queryParams.endTime = params.end_time;

        const rawKlines = await client.request<Array<Array<string | number>>>(
          "/api/v3/klines",
          queryParams,
          false,
          true
        );

        // Transform raw array format to object format
        const klines: Kline[] = rawKlines.map(k => ({
          openTime: k[0] as number,
          open: k[1] as string,
          high: k[2] as string,
          low: k[3] as string,
          close: k[4] as string,
          volume: k[5] as string,
          closeTime: k[6] as number,
          quoteAssetVolume: k[7] as string,
          numberOfTrades: k[8] as number,
          takerBuyBaseAssetVolume: k[9] as string,
          takerBuyQuoteAssetVolume: k[10] as string
        }));

        if (params.response_format === ResponseFormat.JSON) {
          return {
            content: [{ type: "text", text: JSON.stringify(klines, null, 2) }],
            structuredContent: klines
          };
        }

        let text = `# Candlestick Data: ${params.symbol} (${params.interval})\n\n`;
        text += `Showing ${klines.length} candles\n\n`;

        for (const kline of klines.slice(0, 10)) {
          const date = new Date(kline.openTime);
          text += `**${date.toISOString()}** | O: $${parseFloat(kline.open).toFixed(2)} | H: $${parseFloat(kline.high).toFixed(2)} | L: $${parseFloat(kline.low).toFixed(2)} | C: $${parseFloat(kline.close).toFixed(2)} | V: ${parseFloat(kline.volume).toFixed(2)}\n`;
        }

        if (klines.length > 10) {
          text += `\n... and ${klines.length - 10} more candles (use JSON format for full data)`;
        }

        return { content: [{ type: "text", text }] };
      } catch (error) {
        return {
          isError: true,
          content: [{
            type: "text",
            text: `Error getting klines: ${error instanceof Error ? error.message : String(error)}`
          }]
        };
      }
    }
  );
}
