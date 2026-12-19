# Shopify Support Triage MCP (`shopify-support-triage-mcp`)

> **Free 5-Second Online Shopify Support Triage & WISMO Auditor (No Signup):** [Try Free in Browser ->](https://qordjr2037-ctrl.github.io/shopify-support-triage-mcp/?utm_source=gh-readme) | Looking for a lightweight **Gorgias / Zendesk alternative** for Shopify stores? [Get 5 Free Auto-Drafted Replies ($199/mo Pro) ->](https://4eok.185.8.106.224.sslip.io/h/K105?utm_source=gh-readme)


[![Glama MCP Server](https://glama.ai/mcp/servers/@qordjr2037-ctrl/shopify-support-triage-mcp/badge)](https://glama.ai/mcp/servers/@qordjr2037-ctrl/shopify-support-triage-mcp)

Zero-dependency **Model Context Protocol (MCP)** server for Shopify & e-commerce customer support teams (Gorgias / Zendesk / email helpdesks).

- **Free Interactive Web Calculator**: [Shopify Support Queue SLA & BPO Deflection Auditor](https://qordjr2037-ctrl.github.io/shopify-support-triage-mcp/)
- **Managed 24/7 AI Support Team (ReplyRoom)**: [Start $199/mo Shopify AI Support Team](https://4eok.185.8.106.224.sslip.io/h/K105?utm_source=github&utm_medium=readme)

## Tools

| Tool | What it does |
|---|---|
| `triage_support_ticket` | Classifies WISMO, refund/return, order cancel/edit, damaged/wrong item, subscription, and chargeback/VIP risks; outputs SLA target, tags, and AI auto-deflect vs human escalation decision. |
| `draft_shopify_reply` | Generates a policy-compliant customer reply with order number, tracking URL, return-window check, and brand tone (`warm` / `formal`). |
| `audit_support_queue_sla` | Audits a batch of tickets for SLA breaches, P0/P1 risk counts, AI deflection rate %, and estimated monthly BPO labor savings. |

## Quick Start (Claude Desktop / Cursor / MCP Clients)

```json
{
  "mcpServers": {
    "shopify-support-triage": {
      "command": "node",
      "args": ["/path/to/shopify-support-triage-mcp/bin/shopify-support-triage-mcp.js"]
    }
  }
}
```

Or download the `.mcpb` bundle from [GitHub Releases](https://github.com/qordjr2037-ctrl/shopify-support-triage-mcp/releases).

## Self-Test

```bash
node bin/shopify-support-triage-mcp.js --self-test
```

## License

MIT
