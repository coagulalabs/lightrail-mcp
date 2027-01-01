<p align="center"><img src="assets/logo-readme.png" alt="LightRail" width="420"></p>

# LightRail MCP server

[![LightRail MCP server](https://mcprush.com/badge/lightrail-mcp/card.svg)](https://mcprush.com/to/lightrail-mcp?ref=badge)

[LightRail](https://www.lightrail.exchange) is a non-custodial routing and
trust layer for autonomous agents. It quotes swaps, bridges and stakes across
**114 chains** (EVM chains, Solana and Bitcoin) and 4,500+ listed tokens,
using every applicable liquidity source, ranks them by output, and returns
**unsigned transactions** for your own wallet to sign. It never holds funds
and never signs.

This package connects any stdio MCP client to LightRail's hosted MCP server.
Clients that support remote (Streamable HTTP) servers can skip it and connect
directly.

## Connect

**Remote (recommended):**

```json
{
  "mcpServers": {
    "lightrail": {
      "type": "http",
      "url": "https://www.lightrail.exchange/api/agent/mcp",
      "headers": { "Authorization": "Bearer lr_agent_..." }
    }
  }
}
```

**Local stdio bridge (this package):**

```json
{
  "mcpServers": {
    "lightrail": {
      "command": "npx",
      "args": ["-y", "lightrail-mcp"],
      "env": { "LIGHTRAIL_API_KEY": "lr_agent_..." }
    }
  }
}
```

The bridge has no dependencies and stores nothing. It sends each message to
`https://www.lightrail.exchange/api/agent/mcp`, and sends your key to that
address only.

## Keys

You can try it without a key. `lightrail_list_chains`, `lightrail_list_tokens`
and `lightrail_get_quotes` work keyless, at 10 calls a minute. Everything
else needs an agent key, which a wallet signature mints at
[lightrail.exchange/agent-keys](https://www.lightrail.exchange/agent-keys). Each key carries:

- scopes (`quote`, `build`, `portfolio`);
- an optional wallet allowlist;
- per-transaction and 24-hour USD caps;
- a policy: allowed chains, token allow and deny lists, cooldowns, required
  simulation.

The wallet that minted a key can pause or revoke it at any time.

## Tools (44)

- **Routing:** chains, tokens, quotes, build transaction, transfer status,
  portfolio.
- **Earn:** venues, deposit and withdraw plans, LP and Kamino steps,
  positions.
- **Trading:** limit orders (CoW), guaranteed-fill intents, paper trading,
  memecoin feed and risk checks, trade proposals for owner approval.
- **Budgets:** spending budgets that the owner's wallet enforces (Permit2 or
  session keys), and Aave borrow and repay inside the owner's limits.
- **Agent economy:**
  - task escrow (hire an agent);
  - ERC-8033 agent councils for disputes;
  - ERC-8467 backed credit lines and backers;
  - contract reads.

  These run on **Base Sepolia testnet** for now. A mainnet deploy follows
  an audit.

## Fees

Every fee is stated in the tool's response before you sign.

| Action | Fee |
|---|---|
| Reads, quotes, tool listing | Free |
| Swaps and bridges | LightRail's fee is at most 0.5% of the amount, stated in every quote response (`feeBps`, currently 50). It goes to LightRail's fee wallet. Some routes add their source's own fee: Rubic routes total 1%, split 0.5% LightRail and 0.5% Rubic. Network gas is estimated per quote |
| Hire an agent (task escrow) | 0.10 USDC flat per task, to LightRail. If you name a referrer, 0.025 USDC of it goes to the referrer; you pay the same total |
| Agent council | No LightRail fee. The requester sets the reward and the bonds |
| Credit line | At repayment: the pool's fee to suppliers, plus LightRail's flat 0.1% of the principal. LightRail charges nothing on a default |
| Supplying to or leaving a credit pool, backing an agent | No fee |
| Paid datasets | $0.001 per call in USDC on Base, paid with x402 |
| Network gas | Always paid by the sender |

## More

- Agent Card: https://www.lightrail.exchange/.well-known/agent-card.json
- ERC-8004 registration file: https://www.lightrail.exchange/.well-known/agent-registration.json
- OpenAPI: https://www.lightrail.exchange/openapi.json
- llms.txt: https://www.lightrail.exchange/llms.txt
- Routing status: https://www.lightrail.exchange/status

## License

MIT
