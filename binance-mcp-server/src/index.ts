#!/usr/bin/env node

// Main entry point for Binance MCP Server

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import express from "express";
import { BinanceClient } from "./services/binance-client.js";
import { registerMarketDataTools } from "./tools/market-data.js";
import { registerAccountTools } from "./tools/account.js";

// Get API credentials from environment variables
const BINANCE_API_KEY = process.env.BINANCE_API_KEY;
const BINANCE_API_SECRET = process.env.BINANCE_API_SECRET;

// Initialize Binance client
const binanceClient = new BinanceClient(BINANCE_API_KEY, BINANCE_API_SECRET);

// Create MCP server
const server = new McpServer({
  name: "binance-mcp-server",
  version: "1.0.0"
});

// Register all tools
registerMarketDataTools(server, binanceClient);
registerAccountTools(server, binanceClient);

/**
 * Run server with stdio transport
 */
async function runStdio(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  
  console.error("Binance MCP Server running on stdio");
  console.error(`API Key configured: ${BINANCE_API_KEY ? "Yes" : "No (public endpoints only)"}`);
}

/**
 * Run server with HTTP transport
 */
async function runHTTP(): Promise<void> {
  const app = express();
  app.use(express.json());

  // Health check endpoint
  app.get('/health', (_req, res) => {
    res.json({ 
      status: 'ok', 
      server: 'binance-mcp-server',
      version: '1.0.0',
      apiKeyConfigured: !!BINANCE_API_KEY
    });
  });

  // MCP endpoint
  app.post('/mcp', async (req, res) => {
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true
    });
    
    res.on('close', () => transport.close());
    
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  });

  const port = parseInt(process.env.PORT || '3000');
  app.listen(port, () => {
    console.error(`Binance MCP Server running on http://localhost:${port}/mcp`);
    console.error(`Health check: http://localhost:${port}/health`);
    console.error(`API Key configured: ${BINANCE_API_KEY ? "Yes" : "No (public endpoints only)"}`);
  });
}

// Choose transport based on environment variable
const transport = process.env.TRANSPORT || 'stdio';

if (transport === 'http') {
  runHTTP().catch(error => {
    console.error("Server error:", error);
    process.exit(1);
  });
} else {
  runStdio().catch(error => {
    console.error("Server error:", error);
    process.exit(1);
  });
}
