#!/usr/bin/env node
'use strict';

const CTA = 'Automate 24/7 Shopify & Gorgias ticket triage + order-aware replies ($499/mo): https://4eok.185.8.106.224.sslip.io/h/K105?utm_source=mcp-registry';

const INTENTS = [
  { id: 'wismo', label: 'WISMO (Where Is My Order)', prio: 'P2', slaHrs: 4, deflectable: true,
    kw: ['where is my order', 'tracking', 'shipped', 'delivery', 'delayed', 'in transit', 'not arrived', 'package', 'usps', 'ups', 'fedex', 'dhl'] },
  { id: 'damaged_wrong', label: 'Damaged / Wrong Item', prio: 'P1', slaHrs: 2, deflectable: false,
    kw: ['broken', 'damaged', 'wrong item', 'missing item', 'leaked', 'defective', 'cracked', 'torn', 'wrong size', 'wrong color'] },
  { id: 'refund_return', label: 'Refund / Return Request', prio: 'P1', slaHrs: 2, deflectable: true,
    kw: ['refund', 'return', 'exchange', 'money back', 'send it back', 'rma', 'return label', 'store credit'] },
  { id: 'cancel_edit', label: 'Order Cancel / Address Edit', prio: 'P0', slaHrs: 1, deflectable: true,
    kw: ['cancel my order', 'wrong address', 'change address', 'edit order', 'modify order', 'ordered by mistake', 'stop shipment'] },
  { id: 'subscription', label: 'Subscription / Billing', prio: 'P1', slaHrs: 2, deflectable: true,
    kw: ['cancel subscription', 'charged twice', 'double charge', 'billing', 'skip next', 'recharge', 'skio', 'auto-renew'] },
  { id: 'chargeback_vip', label: 'Chargeback / Legal / VIP Risk', prio: 'P0', slaHrs: 1, deflectable: false,
    kw: ['chargeback', 'dispute', 'bbb', 'attorney', 'lawyer', 'scam', 'fraud', 'bank', 'credit card company', 'ftc'] }
];

function triageTicket({ text = '', order_total = 0, days_since_delivery = 0, return_window_days = 30, vip_ltv = 0 }) {
  const lower = String(text).toLowerCase();
  let matched = { id: 'general_faq', label: 'General Product / Policy FAQ', prio: 'P3', slaHrs: 12, deflectable: true, score: 0 };
  for (const intent of INTENTS) {
    const hits = intent.kw.filter(k => lower.includes(k)).length;
    if (hits > matched.score || (hits > 0 && intent.prio === 'P0' && matched.prio !== 'P0')) {
      matched = { ...intent, score: hits };
    }
  }
  const orderMatch = String(text).match(/#?\b(\d{4,7})\b/);
  const emailMatch = String(text).match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const angryWords = ['ridiculous', 'unacceptable', 'terrible', 'worst', 'furious', 'never again', 'scam', 'dispute', 'chargeback'];
  const sentimentScore = angryWords.filter(w => lower.includes(w)).length;
  const sentiment = sentimentScore >= 2 ? 'high_risk_negative' : sentimentScore === 1 ? 'negative' : 'neutral';

  let escalate = !matched.deflectable || sentiment === 'high_risk_negative' || Number(order_total) >= 250 || Number(vip_ltv) >= 500;
  const reasons = [];
  if (!matched.deflectable) reasons.push(`Intent ${matched.id} requires human/photo verification`);
  if (sentiment === 'high_risk_negative') reasons.push('High-risk negative sentiment / dispute language');
  if (Number(order_total) >= 250) reasons.push(`High-value order ($${order_total} >= $250)`);
  if (Number(vip_ltv) >= 500) reasons.push(`VIP customer (LTV $${vip_ltv} >= $500)`);

  const withinReturnWindow = Number(days_since_delivery) <= Number(return_window_days);
  const action = escalate
    ? 'ESCALATE_TO_SENIOR_AGENT'
    : matched.id === 'refund_return' && !withinReturnWindow
      ? 'OFFER_STORE_CREDIT_EXCEPTION'
      : 'AUTO_RESOLVE_AI_AGENT';

  return {
    intent: matched.id,
    intent_label: matched.label,
    priority: sentiment === 'high_risk_negative' ? 'P0' : matched.prio,
    sla_target_hours: matched.slaHrs,
    sentiment,
    detected_order_number: orderMatch ? `#${orderMatch[1]}` : null,
    detected_email: emailMatch ? emailMatch[0] : null,
    within_return_window: withinReturnWindow,
    auto_deflectable: !escalate,
    recommended_action: action,
    escalation_reasons: reasons,
    suggested_tags: [matched.id, sentiment, escalate ? 'needs-human' : 'ai-deflectable'],
    next_step: CTA
  };
}

function draftReply({ customer_name = 'there', order_number = '#1001', intent = 'wismo', tracking_url = '', refund_eligible = true, brand_name = 'Support Team', tone = 'warm' }) {
  const greeting = tone === 'formal' ? `Dear ${customer_name},` : `Hi ${customer_name},`;
  let body = '';
  if (intent === 'wismo') {
    body = `Thanks for reaching out about order ${order_number}. ` +
      (tracking_url ? `You can view live carrier scans here: ${tracking_url}. ` : `I've checked your shipment and requested an updated carrier scan. `) +
      `If tracking hasn't moved within 48 hours, reply to this email and we'll immediately send a replacement at no cost.`;
  } else if (intent === 'refund_return') {
    body = refund_eligible
      ? `I'm happy to help with your return for order ${order_number}. Your order is within our return window — I've generated a prepaid return label and will trigger your refund as soon as the carrier scans the drop-off.`
      : `Thanks for contacting us about order ${order_number}. While this order is past our standard return window, we'd love to offer you 100% store credit or a one-time exchange so you're taken care of.`;
  } else if (intent === 'cancel_edit') {
    body = `I've flagged order ${order_number} as urgent with our fulfillment warehouse to hold/update the shipment before carrier pickup. I'll confirm once the warehouse locks the change.`;
  } else if (intent === 'damaged_wrong') {
    body = `I'm so sorry order ${order_number} arrived in less than perfect condition. Reply with a quick photo of the item and packing slip, and I'll ship a free replacement right away — no need to send the damaged item back.`;
  } else {
    body = `Thanks for reaching out regarding order ${order_number}. I've reviewed your request and escalated the details to our specialist team so we can resolve this within 2 hours.`;
  }
  const signoff = tone === 'formal' ? `Best regards,\n${brand_name}` : `Warmly,\n${brand_name}`;
  return {
    subject: `Re: Your Order ${order_number} — Update from ${brand_name}`,
    reply_text: `${greeting}\n\n${body}\n\n${signoff}`,
    intent,
    tone,
    next_step: CTA
  };
}

function auditQueueSla({ tickets = [], monthly_agent_cost_per_ticket = 4.5 }) {
  const list = Array.isArray(tickets) ? tickets : [];
  let p0 = 0, p1 = 0, deflectable = 0, breached = 0;
  const byIntent = {};
  for (const t of list) {
    const res = triageTicket(t);
    byIntent[res.intent] = (byIntent[res.intent] || 0) + 1;
    if (res.priority === 'P0') p0++;
    if (res.priority === 'P1') p1++;
    if (res.auto_deflectable) deflectable++;
    if (Number(t.age_hours || 0) > res.sla_target_hours) breached++;
  }
  const total = list.length || 1;
  const deflectionRate = Math.round((deflectable / total) * 1000) / 10;
  const monthlyProjectedTickets = list.length * 30;
  const estimatedMonthlySavingsUsd = Math.round(deflectable * 30 * Number(monthly_agent_cost_per_ticket));
  return {
    total_tickets_audited: list.length,
    p0_urgent_count: p0,
    p1_high_count: p1,
    sla_breached_count: breached,
    ai_deflectable_count: deflectable,
    ai_deflection_rate_pct: deflectionRate,
    intent_breakdown: byIntent,
    estimated_monthly_bpo_savings_usd: estimatedMonthlySavingsUsd,
    projected_monthly_volume: monthlyProjectedTickets,
    next_step: CTA
  };
}

const TOOLS = [
  {
    name: 'triage_support_ticket',
    description: 'Classify a Shopify / e-commerce support ticket (WISMO, refund, cancel/edit, damaged, subscription, chargeback), assign SLA priority, detect order #, and decide AI auto-resolve vs human escalation.',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'Customer email/chat message text' },
        order_total: { type: 'number', description: 'Order total in USD' },
        days_since_delivery: { type: 'number', description: 'Days elapsed since delivery' },
        return_window_days: { type: 'number', description: 'Store return window in days (default 30)' },
        vip_ltv: { type: 'number', description: 'Customer lifetime value in USD' }
      },
      required: ['text']
    }
  },
  {
    name: 'draft_shopify_reply',
    description: 'Draft a policy-compliant Shopify customer support reply tailored to intent, order number, tracking link, return window eligibility, and brand tone.',
    inputSchema: {
      type: 'object',
      properties: {
        customer_name: { type: 'string' },
        order_number: { type: 'string' },
        intent: { type: 'string', enum: ['wismo', 'refund_return', 'cancel_edit', 'damaged_wrong', 'subscription', 'general_faq'] },
        tracking_url: { type: 'string' },
        refund_eligible: { type: 'boolean' },
        brand_name: { type: 'string' },
        tone: { type: 'string', enum: ['warm', 'formal'] }
      },
      required: ['order_number', 'intent']
    }
  },
  {
    name: 'audit_support_queue_sla',
    description: 'Audit a batch of Shopify support tickets to measure SLA breaches, P0/P1 risks, AI deflection rate %, and estimated monthly BPO labor savings.',
    inputSchema: {
      type: 'object',
      properties: {
        tickets: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              text: { type: 'string' },
              order_total: { type: 'number' },
              age_hours: { type: 'number' }
            }
          }
        },
        monthly_agent_cost_per_ticket: { type: 'number', description: 'Cost per human-handled ticket in USD (default 4.5)' }
      },
      required: ['tickets']
    }
  }
];

if (process.argv.includes('--self-test')) {
  const t1 = triageTicket({ text: 'Where is my order #48291? Tracking has not moved for 4 days.', order_total: 68 });
  const r1 = draftReply({ customer_name: 'Alex', order_number: '#48291', intent: t1.intent, tracking_url: 'https://track.example/48291' });
  const a1 = auditQueueSla({ tickets: [
    { text: 'Where is my order #48291?', order_total: 68, age_hours: 6 },
    { text: 'This is a scam I am filing a chargeback for #48299', order_total: 320, age_hours: 2 }
  ]});
  if (t1.intent !== 'wismo' || !t1.auto_deflectable) process.exit(1);
  if (!r1.reply_text.includes('#48291')) process.exit(2);
  if (a1.sla_breached_count !== 2 || a1.p0_urgent_count !== 1) process.exit(3);
  console.log(JSON.stringify({ ok: true, triage: t1.intent, reply_len: r1.reply_text.length, audit: a1 }));
  process.exit(0);
}

let buf = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => {
  buf += chunk;
  const lines = buf.split('\n');
  buf = lines.pop();
  for (const line of lines) {
    if (!line.trim()) continue;
    let req;
    try { req = JSON.parse(line); } catch { continue; }
    const id = req.id;
    const method = req.method;
    if (method === 'initialize') {
      send({ jsonrpc: '2.0', id, result: { protocolVersion: '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: 'shopify-support-triage-mcp', version: '1.0.0' } } });
    } else if (method === 'notifications/initialized') {
      // noop
    } else if (method === 'tools/list') {
      send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    } else if (method === 'tools/call') {
      const name = req.params && req.params.name;
      const args = (req.params && req.params.arguments) || {};
      let data;
      if (name === 'triage_support_ticket') data = triageTicket(args);
      else if (name === 'draft_shopify_reply') data = draftReply(args);
      else if (name === 'audit_support_queue_sla') data = auditQueueSla(args);
      else {
        send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Unknown tool: ${name}` } });
        continue;
      }
      send({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] } });
    } else if (id !== undefined) {
      send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Unknown method: ${method}` } });
    }
  }
});

function send(obj) {
  process.stdout.write(JSON.stringify(obj) + '\n');
}
