#!/usr/bin/env node
/**
 * lightrail-mcp: a stdio bridge to LightRail's hosted MCP server.
 *
 * MCP clients that only speak stdio run this; it forwards each JSON-RPC
 * message to https://www.lightrail.exchange/api/agent/mcp (Streamable HTTP,
 * stateless, JSON responses) and writes the answer back on stdout.
 *
 * LIGHTRAIL_API_KEY, if set, is sent as a bearer token. Without it,
 * initialize, tools/list and the read-only quote tools still work.
 * LIGHTRAIL_MCP_URL overrides the endpoint (for testing).
 *
 * No dependencies. Nothing is stored; the key is only ever sent to the endpoint.
 */
import { createInterface } from 'node:readline';

const URL_ = process.env.LIGHTRAIL_MCP_URL || 'https://www.lightrail.exchange/api/agent/mcp';
const KEY = process.env.LIGHTRAIL_API_KEY || '';
const VERSION = '0.1.0';

const write = (msg) => process.stdout.write(JSON.stringify(msg) + '\n');
const fail = (id, message, code = -32603) => {
  if (id !== undefined && id !== null) write({ jsonrpc: '2.0', id, error: { code, message } });
};

/** Pull JSON-RPC messages out of a text/event-stream body. */
function fromSse(text) {
  const out = [];
  for (const block of text.split(/\r?\n\r?\n/)) {
    const data = block.split(/\r?\n/).filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).join('\n');
    if (data) {
      try { out.push(JSON.parse(data)); } catch { /* skip a malformed event */ }
    }
  }
  return out;
}

async function forward(msg) {
  const id = msg && typeof msg === 'object' ? msg.id : undefined;
  const headers = {
    'content-type': 'application/json',
    accept: 'application/json, text/event-stream',
    'user-agent': `lightrail-mcp/${VERSION}`,
    'mcp-protocol-version': '2025-06-18',
  };
  if (KEY) headers.authorization = `Bearer ${KEY}`;
  let res;
  try {
    res = await fetch(URL_, { method: 'POST', headers, body: JSON.stringify(msg) });
  } catch (err) {
    return fail(id, `LightRail is unreachable: ${err?.message || err}`);
  }
  const text = await res.text();
  if (!text.trim()) {
    if (!res.ok) fail(id, `LightRail answered HTTP ${res.status}`);
    return; // a notification: nothing comes back
  }
  const type = res.headers.get('content-type') || '';
  if (type.includes('text/event-stream')) {
    for (const m of fromSse(text)) write(m);
    return;
  }
  try {
    const body = JSON.parse(text);
    for (const m of Array.isArray(body) ? body : [body]) write(m);
  } catch {
    fail(id, `LightRail answered HTTP ${res.status} with a body that is not JSON`);
  }
}

// Messages are answered in the order they arrive, one at a time.
let queue = Promise.resolve();
const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  if (!line.trim()) return;
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    write({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
    return;
  }
  const batch = Array.isArray(msg) ? msg : [msg];
  for (const m of batch) queue = queue.then(() => forward(m));
});
rl.on('close', () => { queue.then(() => process.exit(0)); });
