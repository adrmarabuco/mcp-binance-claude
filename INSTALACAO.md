# Binance MCP Server - Guia de Instalação

## O que é este projeto?

Um servidor MCP (Model Context Protocol) de alta qualidade para integração com a API da Binance. Permite que agentes de IA acessem dados de mercado, gerenciem contas e executem trades na Binance.

## Recursos Implementados

### Ferramentas de Dados de Mercado (sem autenticação necessária)
- `binance_get_price` - Preço atual de qualquer par
- `binance_get_ticker_24hr` - Estatísticas de 24h (volume, máxima/mínima, variação)
- `binance_get_order_book` - Livro de ofertas (bids/asks)
- `binance_get_recent_trades` - Trades executados recentemente
- `binance_get_klines` - Dados OHLCV (candles) para análise técnica

### Ferramentas de Conta e Trading (requer API key)
- `binance_get_account` - Informações da conta e saldos
- `binance_place_order` - Criar ordens LIMIT ou MARKET
- `binance_cancel_order` - Cancelar ordens existentes
- `binance_get_open_orders` - Listar todas as ordens abertas

## Instalação

1. **Extrair o arquivo**
```bash
tar -xzf binance-mcp-server.tar.gz
cd binance-mcp-server
```

2. **Instalar dependências**
```bash
npm install
```

3. **Build do projeto**
```bash
npm run build
```

## Configuração

### Para usar dados de mercado público (sem API key)

Você pode usar todas as ferramentas de mercado sem configuração! Basta iniciar o servidor:

```bash
npm start
```

### Para trading e informações de conta (com API key)

1. **Criar API keys na Binance:**
   - Acesse: https://www.binance.com/en/my/settings/api-management
   - Crie uma nova API key
   - Habilite "Enable Spot & Margin Trading" (se quiser fazer trades)
   - Salve a API Key e Secret Key com segurança

2. **Configurar variáveis de ambiente:**

Crie um arquivo `.env` (baseado no `.env.example`):

```bash
BINANCE_API_KEY=sua_api_key_aqui
BINANCE_API_SECRET=sua_secret_key_aqui
```

3. **Iniciar o servidor:**
```bash
npm start
```

## Modos de Uso

### Modo stdio (padrão) - Para integração local

```bash
npm start
```

Use em configurações de MCP como subprocess.

### Modo HTTP - Para acesso remoto

```bash
TRANSPORT=http PORT=3000 npm start
```

Servidor rodará em `http://localhost:3000/mcp`

Health check: `http://localhost:3000/health`

## Exemplos de Uso

### Obter preço atual do Bitcoin

```json
{
  "tool": "binance_get_price",
  "params": {
    "symbol": "BTCUSDT",
    "response_format": "json"
  }
}
```

### Obter dados de candles para backtesting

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

### Ver saldos da conta

```json
{
  "tool": "binance_get_account",
  "params": {
    "response_format": "json"
  }
}
```

### Colocar ordem LIMIT (⚠️ ATENÇÃO: Executa trades reais!)

```json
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

## Segurança - IMPORTANTE! ⚠️

1. **NUNCA compartilhe sua API secret** - Dá acesso total à sua conta
2. **Use whitelist de IP** - Restrinja o uso da API key a IPs específicos na Binance
3. **Permissões mínimas** - Só habilite trading se realmente precisar
4. **Chaves separadas** - Use API keys diferentes para produção e desenvolvimento
5. **Monitore uso** - Verifique regularmente o uso da sua API key na Binance
6. **Rotação de chaves** - Troque suas API keys periodicamente

## Casos de Uso

### Trading Quantitativo
- Baixar dados históricos de candles para backtesting
- Acessar order book em tempo real para análise de microestrutura
- Monitorar trades recentes para análise de fluxo de ordens

### Gestão de Portfólio
- Verificar saldos e posições da conta
- Monitorar ordens abertas em todos os pares
- Executar trades programaticamente

### Pesquisa de Mercado
- Analisar estatísticas de 24h de múltiplos pares
- Estudar movimentos de preço e padrões de volume
- Exportar dados de mercado para análise externa

### Trading Algorítmico
- Implementar estratégias de trading automatizadas
- Executar trades baseados em indicadores técnicos
- Gerenciar risco através de ordens programáticas

## Limitações

- **Sem suporte WebSocket** - Usa apenas REST API (integração WebSocket planejada)
- **Apenas Spot** - Sem futuros, margin ou outros tipos de produtos
- **Sem streaming** - Polling necessário para atualizações em tempo real
- **Tipos limitados de ordem** - Suporta apenas LIMIT e MARKET (sem STOP_LOSS, etc.)

## Arquitetura

```
binance-mcp-server/
├── src/
│   ├── index.ts                 # Ponto de entrada do servidor
│   ├── constants.ts             # URLs da API e configuração
│   ├── types.ts                 # Definições de tipos TypeScript
│   ├── services/
│   │   └── binance-client.ts    # Cliente da API com autenticação HMAC
│   └── tools/
│       ├── market-data.ts       # Ferramentas de dados de mercado
│       └── account.ts           # Ferramentas de conta e trading
├── dist/                        # JavaScript compilado
├── build.mjs                    # Script de build com esbuild
├── package.json
├── tsconfig.json
└── README.md
```

## Tratamento de Erros

O servidor fornece mensagens de erro claras e acionáveis:

- **Erros de autenticação** - Verifique configuração de API key e secret
- **Símbolo inválido** - Verifique se o par existe na Binance
- **Saldo insuficiente** - Garanta que a conta tem fundos suficientes
- **Rate limit** - Reduza frequência de requests
- **Erros de rede** - Verifique conexão com internet

## Disclaimer ⚠️

Este software é para fins educacionais e de pesquisa. Trading de criptomoedas envolve riscos substanciais. Os autores não são responsáveis por perdas financeiras. Sempre:

- Teste com quantidades pequenas primeiro
- Entenda os riscos do trading de criptomoedas
- Use Binance Testnet para desenvolvimento
- Nunca opere com dinheiro que não pode perder
- Consulte consultores financeiros antes de investir

## Recursos

- [Documentação da API Binance](https://developers.binance.com/docs/binance-spot-api-docs/rest-api)
- [Model Context Protocol](https://modelcontextprotocol.io/)
- [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)

## Suporte

Para problemas ou dúvidas:
- Verifique status da API Binance: https://www.binance.com/en/support/announcement
- Revise a documentação da API Binance
- Verifique os logs de erro do servidor
