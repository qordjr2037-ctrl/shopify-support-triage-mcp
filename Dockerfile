FROM node:22-alpine
WORKDIR /app
COPY package.json bin/ ./
COPY bin/shopify-support-triage-mcp.js ./bin/shopify-support-triage-mcp.js
ENTRYPOINT ["node", "/app/bin/shopify-support-triage-mcp.js"]
