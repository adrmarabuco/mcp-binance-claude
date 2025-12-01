// Account and trading tools for Binance MCP server

import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { BinanceClient } from "../services/binance-client.js";
import { ResponseFormat, CHARACTER_LIMIT } from "../constants.js";
import type { AccountInfo, Order } from "../types.js";

const SymbolSchema = z.string()
  .min(1)
  .max(20)
  .toUpperCase()
  .describe("Trading pair symbol (e.g., BTCUSDT, ETHUSDT)");

const ResponseFormatSchema = z.nativeEnum(ResponseFormat)
  .default(ResponseFormat.MARKDOWN)
  .describe("Output format: 'markdown' for human-readable or 'json' for machine-readable");

/**
 * Register account and trading tools with the MCP server
 */
export function registerAccountTools(server: McpServer, client: BinanceClient): void {
  
  // Get account information
  server.registerTool(
    "binance_get_account",
    {
      title: "Get Account Information",
      description: `Get current account information including balances and trading permissions.

This tool retrieves comprehensive account information including all asset balances (free and locked), trading permissions, commission rates, and account type. Requires API key and secret.

Args:
  - response_format ('markdown' | 'json'): Output format (default: 'markdown')

Returns:
  For JSON format:
  {
    "makerCommission": number,    // Maker commission rate
    "takerCommission": number,    // Taker commission rate
    "canTrade": boolean,          // Trading permission
    "canWithdraw": boolean,       // Withdrawal permission
    "canDeposit": boolean,        // Deposit permission
    "accountType": string,        // Account type (e.g., SPOT)
    "balances": [
      {
        "asset": string,          // Asset symbol (e.g., BTC, USDT)
        "free": string,           // Available balance
        "locked": string          // Locked balance (in orders)
      },
      ...
    ]
  }

Examples:
  - Use when: "Show my account balances"
  - Use when: "What's my BTC balance?"
  - Use when: "Check my trading permissions"

Error Handling:
  - Returns "Error: API key and secret required" if credentials not configured
  - Returns "Error: Invalid API key" for authentication issues`,
      inputSchema: z.object({
        response_format: ResponseFormatSchema
      }).strict(),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
      }
    },
    async (params) => {
      try {
        const account = await client.request<AccountInfo>(
          "/api/v3/account",
          {},
          true
        );

        // Filter out zero balances for cleaner output
        const nonZeroBalances = account.balances.filter(
          b => parseFloat(b.free) > 0 || parseFloat(b.locked) > 0
        );

        if (params.response_format === ResponseFormat.JSON) {
          const output = { ...account, balances: nonZeroBalances };
          return {
            content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
            structuredContent: output
          };
        }

        let text = `# Account Information\n\n`;
        text += `**Account Type:** ${account.accountType}\n`;
        text += `**Can Trade:** ${account.canTrade ? "Yes" : "No"}\n`;
        text += `**Can Withdraw:** ${account.canWithdraw ? "Yes" : "No"}\n`;
        text += `**Can Deposit:** ${account.canDeposit ? "Yes" : "No"}\n\n`;
        text += `**Maker Commission:** ${account.makerCommission / 10000}%\n`;
        text += `**Taker Commission:** ${account.takerCommission / 10000}%\n\n`;
        
        text += `## Balances (Non-Zero)\n\n`;
        for (const balance of nonZeroBalances) {
          const free = parseFloat(balance.free);
          const locked = parseFloat(balance.locked);
          const total = free + locked;
          text += `**${balance.asset}**\n`;
          text += `  - Free: ${free.toFixed(8)}\n`;
          if (locked > 0) {
            text += `  - Locked: ${locked.toFixed(8)}\n`;
          }
          text += `  - Total: ${total.toFixed(8)}\n\n`;
        }

        return { content: [{ type: "text", text }] };
      } catch (error) {
        return {
          isError: true,
          content: [{
            type: "text",
            text: `Error getting account info: ${error instanceof Error ? error.message : String(error)}. Make sure API key and secret are configured.`
          }]
        };
      }
    }
  );

  // Place a new order
  server.registerTool(
    "binance_place_order",
    {
      title: "Place New Order",
      description: `Place a new order on Binance Spot market.

This tool creates a new trading order. Supports LIMIT and MARKET order types. Use with caution as this performs actual trades. Requires API key and secret with trading permissions.

Args:
  - symbol (string): Trading pair symbol (e.g., BTCUSDT, ETHUSDT)
  - side ('BUY' | 'SELL'): Order side
  - type ('LIMIT' | 'MARKET'): Order type
  - quantity (number): Order quantity in base asset
  - price (number, optional): Limit price (required for LIMIT orders)
  - time_in_force (string, optional): Time in force (GTC, IOC, FOK) - default GTC for LIMIT
  - response_format ('markdown' | 'json'): Output format (default: 'markdown')

Returns:
  For JSON format:
  {
    "symbol": string,
    "orderId": number,
    "clientOrderId": string,
    "transactTime": number,
    "price": string,
    "origQty": string,
    "executedQty": string,
    "status": string,
    "type": string,
    "side": string
  }

Examples:
  - Use when: "Buy 0.001 BTC at $43,000" -> params with symbol="BTCUSDT", side="BUY", type="LIMIT", quantity=0.001, price=43000
  - Use when: "Market buy $100 of ETH" -> Calculate quantity, then use type="MARKET"
  - WARNING: This executes real trades with real money!

Error Handling:
  - Returns "Error: API key required" if not configured
  - Returns "Error: Insufficient balance" if not enough funds
  - Returns "Error: Price required for LIMIT orders"`,
      inputSchema: z.object({
        symbol: SymbolSchema,
        side: z.enum(["BUY", "SELL"]).describe("Order side"),
        type: z.enum(["LIMIT", "MARKET"]).describe("Order type"),
        quantity: z.number().positive().describe("Order quantity"),
        price: z.number().positive().optional().describe("Limit price (required for LIMIT orders)"),
        time_in_force: z.enum(["GTC", "IOC", "FOK"]).optional().describe("Time in force (default: GTC)"),
        response_format: ResponseFormatSchema
      }).strict(),
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: false,
        openWorldHint: false
      }
    },
    async (params) => {
      try {
        // Validate LIMIT order requirements
        if (params.type === "LIMIT" && !params.price) {
          return {
            isError: true,
            content: [{
              type: "text",
              text: "Error: Price is required for LIMIT orders"
            }]
          };
        }

        const orderParams: Record<string, unknown> = {
          symbol: params.symbol,
          side: params.side,
          type: params.type,
          quantity: params.quantity
        };

        if (params.type === "LIMIT") {
          orderParams.price = params.price;
          orderParams.timeInForce = params.time_in_force || "GTC";
        }

        const order = await client.postRequest<Order>(
          "/api/v3/order",
          orderParams,
          true
        );

        if (params.response_format === ResponseFormat.JSON) {
          return {
            content: [{ type: "text", text: JSON.stringify(order, null, 2) }],
            structuredContent: order
          };
        }

        let text = `# Order Placed Successfully\n\n`;
        text += `**Symbol:** ${order.symbol}\n`;
        text += `**Order ID:** ${order.orderId}\n`;
        text += `**Side:** ${order.side}\n`;
        text += `**Type:** ${order.type}\n`;
        text += `**Status:** ${order.status}\n`;
        text += `**Quantity:** ${order.origQty}\n`;
        if (order.price !== "0.00000000") {
          text += `**Price:** $${parseFloat(order.price).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 8 })}\n`;
        }
        text += `**Executed Quantity:** ${order.executedQty}\n`;
        text += `**Client Order ID:** ${order.clientOrderId}\n`;

        return { content: [{ type: "text", text }] };
      } catch (error) {
        return {
          isError: true,
          content: [{
            type: "text",
            text: `Error placing order: ${error instanceof Error ? error.message : String(error)}. Ensure you have trading permissions and sufficient balance.`
          }]
        };
      }
    }
  );

  // Cancel an order
  server.registerTool(
    "binance_cancel_order",
    {
      title: "Cancel Order",
      description: `Cancel an active order on Binance.

This tool cancels an existing open order. Requires either orderId or origClientOrderId. Use with caution as cancellation is immediate.

Args:
  - symbol (string): Trading pair symbol (e.g., BTCUSDT, ETHUSDT)
  - order_id (number, optional): Binance order ID
  - orig_client_order_id (string, optional): Original client order ID
  - response_format ('markdown' | 'json'): Output format (default: 'markdown')

Note: Must provide either order_id or orig_client_order_id

Returns:
  Order cancellation details including final status

Examples:
  - Use when: "Cancel order 12345 for BTCUSDT" -> params with symbol="BTCUSDT", order_id=12345
  - Use when: "Cancel my pending ETH order" -> Get order ID first, then cancel

Error Handling:
  - Returns "Error: Order not found" if order doesn't exist
  - Returns "Error: Must provide order_id or orig_client_order_id"`,
      inputSchema: z.object({
        symbol: SymbolSchema,
        order_id: z.number().int().optional().describe("Binance order ID"),
        orig_client_order_id: z.string().optional().describe("Original client order ID"),
        response_format: ResponseFormatSchema
      }).strict(),
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
        openWorldHint: false
      }
    },
    async (params) => {
      try {
        if (!params.order_id && !params.orig_client_order_id) {
          return {
            isError: true,
            content: [{
              type: "text",
              text: "Error: Must provide either order_id or orig_client_order_id"
            }]
          };
        }

        const cancelParams: Record<string, unknown> = {
          symbol: params.symbol
        };

        if (params.order_id) {
          cancelParams.orderId = params.order_id;
        }
        if (params.orig_client_order_id) {
          cancelParams.origClientOrderId = params.orig_client_order_id;
        }

        const result = await client.deleteRequest<Order>(
          "/api/v3/order",
          cancelParams,
          true
        );

        if (params.response_format === ResponseFormat.JSON) {
          return {
            content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
            structuredContent: result
          };
        }

        let text = `# Order Cancelled\n\n`;
        text += `**Symbol:** ${result.symbol}\n`;
        text += `**Order ID:** ${result.orderId}\n`;
        text += `**Status:** ${result.status}\n`;
        text += `**Side:** ${result.side}\n`;
        text += `**Type:** ${result.type}\n`;
        text += `**Original Quantity:** ${result.origQty}\n`;
        text += `**Executed Quantity:** ${result.executedQty}\n`;

        return { content: [{ type: "text", text }] };
      } catch (error) {
        return {
          isError: true,
          content: [{
            type: "text",
            text: `Error cancelling order: ${error instanceof Error ? error.message : String(error)}`
          }]
        };
      }
    }
  );

  // Get open orders
  server.registerTool(
    "binance_get_open_orders",
    {
      title: "Get Open Orders",
      description: `Get all currently open orders for a symbol or all symbols.

This tool retrieves all active (open) orders. Can filter by specific trading pair or get all open orders across all pairs.

Args:
  - symbol (string, optional): Trading pair symbol (if not provided, returns all open orders)
  - response_format ('markdown' | 'json'): Output format (default: 'markdown')

Returns:
  Array of open order objects with details about each order

Examples:
  - Use when: "Show my open orders for Bitcoin" -> params with symbol="BTCUSDT"
  - Use when: "List all my pending orders" -> params with no symbol

Error Handling:
  - Returns "Error: API key required" if not configured`,
      inputSchema: z.object({
        symbol: z.string().optional().describe("Trading pair symbol (optional)"),
        response_format: ResponseFormatSchema
      }).strict(),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
      }
    },
    async (params) => {
      try {
        const queryParams: Record<string, unknown> = {};
        if (params.symbol) {
          queryParams.symbol = params.symbol;
        }

        const orders = await client.request<Order[]>(
          "/api/v3/openOrders",
          queryParams,
          true
        );

        if (params.response_format === ResponseFormat.JSON) {
          return {
            content: [{ type: "text", text: JSON.stringify(orders, null, 2) }],
            structuredContent: orders
          };
        }

        if (orders.length === 0) {
          return {
            content: [{
              type: "text",
              text: params.symbol 
                ? `No open orders found for ${params.symbol}` 
                : "No open orders found"
            }]
          };
        }

        let text = `# Open Orders${params.symbol ? ` - ${params.symbol}` : ""}\n\n`;
        text += `Total: ${orders.length} orders\n\n`;

        for (const order of orders) {
          text += `**Order ID:** ${order.orderId}\n`;
          text += `**Symbol:** ${order.symbol}\n`;
          text += `**Side:** ${order.side} | **Type:** ${order.type}\n`;
          text += `**Status:** ${order.status}\n`;
          text += `**Price:** $${parseFloat(order.price).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 8 })}\n`;
          text += `**Quantity:** ${order.origQty} | **Executed:** ${order.executedQty}\n`;
          text += `**Time:** ${new Date(order.time).toISOString()}\n`;
          text += `---\n\n`;
        }

        if (text.length > CHARACTER_LIMIT) {
          text = text.substring(0, CHARACTER_LIMIT) + "\n\n[Response truncated - use JSON format for full data]";
        }

        return { content: [{ type: "text", text }] };
      } catch (error) {
        return {
          isError: true,
          content: [{
            type: "text",
            text: `Error getting open orders: ${error instanceof Error ? error.message : String(error)}`
          }]
        };
      }
    }
  );
}
