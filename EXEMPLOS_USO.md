# Exemplos Práticos de Uso - Binance MCP Server

## Configuração Inicial

### 1. Instalação
```bash
tar -xzf binance-mcp-server.tar.gz
cd binance-mcp-server
npm install
npm run build
```

### 2. Configuração de API Keys (Opcional)

Crie arquivo `.env`:
```bash
BINANCE_API_KEY=sua_api_key_aqui
BINANCE_API_SECRET=sua_secret_key_aqui
```

### 3. Iniciar Servidor

**Modo stdio (para integração local):**
```bash
npm start
```

**Modo HTTP (para acesso remoto):**
```bash
TRANSPORT=http PORT=3000 npm start
```

## Exemplos de Ferramentas

### 1. Dados de Mercado (Sem Autenticação Necessária)

#### Obter Preço Atual

**Request:**
```json
{
  "tool": "binance_get_price",
  "params": {
    "symbol": "BTCUSDT",
    "response_format": "json"
  }
}
```

**Response:**
```json
{
  "symbol": "BTCUSDT",
  "price": "43250.50"
}
```

#### Estatísticas de 24h

**Request:**
```json
{
  "tool": "binance_get_ticker_24hr",
  "params": {
    "symbol": "ETHUSDT",
    "response_format": "markdown"
  }
}
```

**Response:**
```markdown
# 24hr Statistics: ETHUSDT

**Current Price:** $2,250.75
**24h Change:** +$52.30 (+2.38%)

**High:** $2,280.00
**Low:** $2,190.50
**Open:** $2,198.45

**Volume (24h):** 145,832.50 ETH
**Quote Volume (24h):** $327,450,123.00

**Bid:** $2,250.50
**Ask:** $2,251.00

**Trades:** 234,567
```

#### Order Book (Livro de Ofertas)

**Request:**
```json
{
  "tool": "binance_get_order_book",
  "params": {
    "symbol": "BTCUSDT",
    "limit": 10,
    "response_format": "json"
  }
}
```

**Response:**
```json
{
  "lastUpdateId": 12345678,
  "bids": [
    ["43250.50", "1.523"],
    ["43250.00", "0.850"],
    ["43249.50", "2.100"]
  ],
  "asks": [
    ["43251.00", "2.105"],
    ["43251.50", "1.200"],
    ["43252.00", "0.950"]
  ]
}
```

#### Trades Recentes

**Request:**
```json
{
  "tool": "binance_get_recent_trades",
  "params": {
    "symbol": "BTCUSDT",
    "limit": 10,
    "response_format": "json"
  }
}
```

#### Dados de Candles para Backtesting

**Request:**
```json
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

**Response (exemplo de um candle):**
```json
[
  {
    "openTime": 1638360000000,
    "open": "43250.50",
    "high": "43450.00",
    "low": "43100.25",
    "close": "43380.75",
    "volume": "123.456",
    "closeTime": 1638363599999,
    "quoteAssetVolume": "5345678.90",
    "numberOfTrades": 1234,
    "takerBuyBaseAssetVolume": "65.432",
    "takerBuyQuoteAssetVolume": "2834567.89"
  }
]
```

**Intervalos disponíveis:**
- Segundos: `1s`
- Minutos: `1m`, `3m`, `5m`, `15m`, `30m`
- Horas: `1h`, `2h`, `4h`, `6h`, `8h`, `12h`
- Dias: `1d`, `3d`
- Semanas: `1w`
- Meses: `1M`

### 2. Conta e Trading (Requer API Key)

#### Ver Informações da Conta

**Request:**
```json
{
  "tool": "binance_get_account",
  "params": {
    "response_format": "json"
  }
}
```

**Response:**
```json
{
  "makerCommission": 10,
  "takerCommission": 10,
  "canTrade": true,
  "canWithdraw": true,
  "canDeposit": true,
  "accountType": "SPOT",
  "balances": [
    {
      "asset": "BTC",
      "free": "1.25000000",
      "locked": "0.05000000"
    },
    {
      "asset": "USDT",
      "free": "5000.00000000",
      "locked": "1000.00000000"
    }
  ]
}
```

#### Listar Ordens Abertas

**Para um símbolo específico:**
```json
{
  "tool": "binance_get_open_orders",
  "params": {
    "symbol": "BTCUSDT",
    "response_format": "json"
  }
}
```

**Para todos os símbolos:**
```json
{
  "tool": "binance_get_open_orders",
  "params": {
    "response_format": "json"
  }
}
```

#### Colocar Ordem LIMIT

⚠️ **ATENÇÃO: Isso executa uma ordem real!**

**Request:**
```json
{
  "tool": "binance_place_order",
  "params": {
    "symbol": "BTCUSDT",
    "side": "BUY",
    "type": "LIMIT",
    "quantity": 0.001,
    "price": 43000,
    "time_in_force": "GTC",
    "response_format": "json"
  }
}
```

**Response:**
```json
{
  "symbol": "BTCUSDT",
  "orderId": 12345678,
  "clientOrderId": "x-R4BD3S82...",
  "transactTime": 1638360000000,
  "price": "43000.00",
  "origQty": "0.00100000",
  "executedQty": "0.00000000",
  "status": "NEW",
  "type": "LIMIT",
  "side": "BUY"
}
```

**Parâmetros:**
- `side`: "BUY" ou "SELL"
- `type`: "LIMIT" ou "MARKET"
- `time_in_force`: "GTC" (Good Till Cancel), "IOC" (Immediate or Cancel), "FOK" (Fill or Kill)

#### Ordem MARKET

**Request:**
```json
{
  "tool": "binance_place_order",
  "params": {
    "symbol": "BTCUSDT",
    "side": "BUY",
    "type": "MARKET",
    "quantity": 0.001,
    "response_format": "json"
  }
}
```

#### Cancelar Ordem

**Por Order ID:**
```json
{
  "tool": "binance_cancel_order",
  "params": {
    "symbol": "BTCUSDT",
    "order_id": 12345678,
    "response_format": "json"
  }
}
```

**Por Client Order ID:**
```json
{
  "tool": "binance_cancel_order",
  "params": {
    "symbol": "BTCUSDT",
    "orig_client_order_id": "x-R4BD3S82...",
    "response_format": "json"
  }
}
```

## Casos de Uso Completos

### Caso 1: Download de Dados Históricos para Backtesting

```bash
# 1. Obter 1000 candles de 1h para Bitcoin
{
  "tool": "binance_get_klines",
  "params": {
    "symbol": "BTCUSDT",
    "interval": "1h",
    "limit": 1000,
    "response_format": "json"
  }
}

# 2. Salvar dados em arquivo
# 3. Usar no FreqTrade/FreqAI para backtesting
```

### Caso 2: Monitoramento de Mercado em Tempo Real

```bash
# 1. Obter preços de múltiplos pares
for symbol in BTCUSDT ETHUSDT BNBUSDT; do
  {
    "tool": "binance_get_price",
    "params": {
      "symbol": "$symbol",
      "response_format": "json"
    }
  }
done

# 2. Obter estatísticas de 24h
{
  "tool": "binance_get_ticker_24hr",
  "params": {
    "symbol": "BTCUSDT",
    "response_format": "markdown"
  }
}
```

### Caso 3: Análise de Order Book

```bash
# 1. Obter order book profundo
{
  "tool": "binance_get_order_book",
  "params": {
    "symbol": "BTCUSDT",
    "limit": 100,
    "response_format": "json"
  }
}

# 2. Calcular spread, liquidez, etc.
# 3. Identificar níveis de suporte/resistência
```

### Caso 4: Trading Automatizado

```bash
# 1. Verificar saldo
{
  "tool": "binance_get_account",
  "params": {
    "response_format": "json"
  }
}

# 2. Analisar mercado
{
  "tool": "binance_get_ticker_24hr",
  "params": {
    "symbol": "BTCUSDT",
    "response_format": "json"
  }
}

# 3. Colocar ordem
{
  "tool": "binance_place_order",
  "params": {
    "symbol": "BTCUSDT",
    "side": "BUY",
    "type": "LIMIT",
    "quantity": 0.001,
    "price": 43000,
    "response_format": "json"
  }
}

# 4. Monitorar ordem
{
  "tool": "binance_get_open_orders",
  "params": {
    "symbol": "BTCUSDT",
    "response_format": "json"
  }
}

# 5. Cancelar se necessário
{
  "tool": "binance_cancel_order",
  "params": {
    "symbol": "BTCUSDT",
    "order_id": 12345678,
    "response_format": "json"
  }
}
```

## Testando com curl (Modo HTTP)

### Iniciar servidor HTTP
```bash
TRANSPORT=http PORT=3000 npm start
```

### Testar endpoint de saúde
```bash
curl http://localhost:3000/health
```

### Chamar ferramenta via HTTP
```bash
curl -X POST http://localhost:3000/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "tools/call",
    "params": {
      "name": "binance_get_price",
      "arguments": {
        "symbol": "BTCUSDT",
        "response_format": "json"
      }
    },
    "id": 1
  }'
```

## Dicas de Uso

### Performance
- Use JSON format para grandes volumes de dados
- Configure limit apropriadamente (não sempre o máximo)
- Para real-time, considere polling interval adequado

### Segurança
- Sempre teste com quantidades pequenas primeiro
- Use LIMIT orders ao invés de MARKET quando possível
- Monitore suas ordens abertas regularmente
- Configure stop-loss manualmente se necessário

### Debugging
- Use markdown format para visualização rápida
- Verifique logs do servidor para erros
- Health endpoint mostra se API key está configurada

### Integração com FreqTrade
```python
# Exemplo de uso em estratégia FreqTrade
import requests

def populate_indicators(self, dataframe, metadata):
    # Obter dados adicionais via MCP
    response = requests.post('http://localhost:3000/mcp', json={
        'jsonrpc': '2.0',
        'method': 'tools/call',
        'params': {
            'name': 'binance_get_ticker_24hr',
            'arguments': {
                'symbol': metadata['pair'].replace('/', ''),
                'response_format': 'json'
            }
        },
        'id': 1
    })
    
    ticker_data = response.json()
    # Processar dados...
    
    return dataframe
```

## Troubleshooting

### "Error: API key required"
- Configure BINANCE_API_KEY e BINANCE_API_SECRET
- Reinicie o servidor após configurar

### "Error: Invalid symbol"
- Verifique se o símbolo existe na Binance
- Use formato correto: BTCUSDT (não BTC/USDT)
- Símbolos devem estar em uppercase

### "Error: Insufficient balance"
- Verifique saldo da conta
- Considere fundos locked em outras ordens

### "Error: Rate limit exceeded"
- Reduza frequência de requests
- Use WebSocket em produção (futuro)
- Implemente backoff exponencial
