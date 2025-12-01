# Binance MCP Server

A high-quality Model Context Protocol (MCP) server for integrating Binance cryptocurrency exchange API. Enables AI agents to access market data, manage accounts, and execute trades on Binance Spot markets.

## Features

### Market Data Tools
- **binance_get_price** - Get current price for any trading pair
- **binance_get_ticker_24hr** - Get 24-hour ticker statistics (volume, high/low, price change)
- **binance_get_order_book** - Get order book depth (bids and asks)
- **binance_get_recent_trades** - Get recent executed trades
- **binance_get_klines** - Get candlestick/OHLCV data for technical analysis

### Account & Trading Tools
- **binance_get_account** - Get account information and balances
- **binance_place_order** - Place new LIMIT or MARKET orders
- **binance_cancel_order** - Cancel existing orders
- **binance_get_open_orders** - List all open orders

## Installation

```bash
cd binance-mcp-server
npm install
npm run build
```

## Configuration

### API Credentials (Optional for Market Data)

Public market data endpoints work without API credentials. For account and trading operations, you need Binance API keys:

1. Create API keys on Binance:
   - Go to https://www.binance.com/en/my/settings/api-management
   - Create new API key
   - Enable "Enable Spot & Margin Trading" if you want trading capabilities
   - Save API Key and Secret Key securely

2. Set environment variables:

```bash
export BINANCE_API_KEY="your_api_key_here"
export BINANCE_API_SECRET="your_secret_key_here"
```

### Security Best Practices

⚠️ **IMPORTANT SECURITY NOTES:**

- **Never share your API secret** - It provides full access to your account
- **Use IP whitelist** - Restrict API key usage to specific IP addresses
- **Enable trading only if needed** - For read-only access, don't enable trading permissions
- **Use separate keys** - Create different API keys for different purposes
- **Monitor API usage** - Regularly check your API key usage on Binance
- **Rotate keys** - Periodically create new keys and delete old ones

## Usage

### Stdio Transport (Default)

Run as a subprocess for local integrations:

```bash
npm start
```

Or with custom Node path:

```bash
node dist/index.js
```

### HTTP Transport

Run as a web service for remote access:

```bash
TRANSPORT=http PORT=3000 npm start
```

Access the server at `http://localhost:3000/mcp`

Health check: `http://localhost:3000/health`

## Example Tool Calls

### Get Current Bitcoin Price

```typescript
{
  "tool": "binance_get_price",
  "params": {
    "symbol": "BTCUSDT",
    "response_format": "json"
  }
}
```

Response:
```json
{
  "symbol": "BTCUSDT",
  "price": "43250.50"
}
```

### Get 24hr Ticker Statistics

```typescript
{
  "tool": "binance_get_ticker_24hr",
  "params": {
    "symbol": "ETHUSDT"
  }
}
```

### Get Candlestick Data for Backtesting

```typescript
{
  "tool": "binance_get_klines",
  "params": {
    "symbol": "BTCUSDT",
    "interval": "1h",
    "limit": 100,
    "response_format": "json"
  }
}
```

### Get Account Balances

```typescript
{
  "tool": "binance_get_account",
  "params": {
    "response_format": "json"
  }
}
```

### Place a Limit Order

⚠️ **This executes real trades!**

```typescript
{
  "tool": "binance_place_order",
  "params": {
    "symbol": "BTCUSDT",
    "side": "BUY",
    "type": "LIMIT",
    "quantity": 0.001,
    "price": 43000,
    "time_in_force": "GTC"
  }
}
```

### Get Order Book Depth

```typescript
{
  "tool": "binance_get_order_book",
  "params": {
    "symbol": "BTCUSDT",
    "limit": 20
  }
}
```

## Response Formats

All tools support two response formats:

- **markdown** (default) - Human-readable formatted text
- **json** - Structured data for programmatic processing

Specify format using the `response_format` parameter.

## Use Cases

### Quantitative Trading
- Download historical candlestick data for backtesting
- Access real-time order book for market microstructure analysis
- Monitor recent trades for order flow analysis

### Portfolio Management
- Check account balances and positions
- Monitor open orders across all trading pairs
- Execute trades programmatically

### Market Research
- Analyze 24hr ticker statistics across multiple pairs
- Study price movements and volume patterns
- Export market data for external analysis

### Algorithmic Trading
- Implement automated trading strategies
- Execute trades based on technical indicators
- Manage risk through programmatic order placement

## API Rate Limits

Binance enforces rate limits on API requests:

- **Public endpoints** (market data): Higher limits, no authentication required
- **Private endpoints** (account/trading): Lower limits, requires authentication

The server handles rate limit responses gracefully. If you encounter rate limits:
- Use websocket streams for real-time data (not yet implemented in this MCP)
- Increase interval between requests
- Cache data when possible

## Architecture

```
binance-mcp-server/
├── src/
│   ├── index.ts                 # Main server entry point
│   ├── constants.ts             # API URLs and configuration
│   ├── types.ts                 # TypeScript type definitions
│   ├── services/
│   │   └── binance-client.ts    # API client with HMAC authentication
│   └── tools/
│       ├── market-data.ts       # Market data tools
│       └── account.ts           # Account and trading tools
├── dist/                        # Compiled JavaScript
├── package.json
├── tsconfig.json
└── README.md
```

## Error Handling

The server provides clear, actionable error messages:

- **Authentication errors** - Check API key and secret configuration
- **Invalid symbol** - Verify trading pair exists on Binance
- **Insufficient balance** - Ensure account has enough funds
- **Rate limit** - Reduce request frequency
- **Network errors** - Check internet connection

## Limitations

- **No WebSocket support** - Uses REST API only (WebSocket integration planned)
- **Spot trading only** - No futures, margin, or other product types
- **No streaming data** - Polling required for real-time updates
- **Limited order types** - Supports LIMIT and MARKET only (no STOP_LOSS, etc.)

## Contributing

Contributions are welcome! Areas for improvement:

- WebSocket streaming for real-time data
- Additional order types (STOP_LOSS, TAKE_PROFIT, etc.)
- Futures trading support
- Advanced trading features (OCO orders, etc.)
- Rate limiting and request optimization

## License

MIT

## Disclaimer

⚠️ **TRADING DISCLAIMER:**

This software is for educational and research purposes. Cryptocurrency trading carries substantial risk. The authors and contributors are not responsible for any financial losses incurred through the use of this software. Always:

- Test with small amounts first
- Understand the risks of cryptocurrency trading
- Use Binance Testnet for development
- Never trade with money you cannot afford to lose
- Consult with financial advisors before making investment decisions

## Resources

- [Binance API Documentation](https://developers.binance.com/docs/binance-spot-api-docs/rest-api)
- [Model Context Protocol](https://modelcontextprotocol.io/)
- [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)

## Support

For issues or questions:
- Check Binance API status: https://www.binance.com/en/support/announcement
- Review Binance API documentation
- Open an issue in this repository
