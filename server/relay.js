import { createServer } from 'node:http';
import { createMakePayPaymentLink, verifyMakePayWebhook } from './makepay.js';

const entitlementStore = new Map();

export function loadProducts(env = process.env) {
  if (env.MAKEPAY_PRODUCTS_JSON) {
    return JSON.parse(env.MAKEPAY_PRODUCTS_JSON);
  }

  return {
    supporter_pack: {
      title: 'Supporter Pack',
      amount: '4.99',
      currency: 'USD',
      entitlement: 'supporter',
    },
  };
}

export function buildPayload(product, productId, playerId, metadata = {}) {
  return {
    title: product.title,
    amount: product.amount,
    currency: product.currency || 'USD',
    returnUrl: product.returnUrl,
    successUrl: product.successUrl || product.returnUrl,
    failureUrl: product.failureUrl || product.returnUrl,
    metadata: {
      ...metadata,
      source: 'gamemaker',
      productId,
      playerId,
      entitlement: product.entitlement,
    },
  };
}

export function createRelayServer(env = process.env, fetchImpl = fetch) {
  const products = loadProducts(env);

  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);

      if (request.method === 'POST' && url.pathname === '/checkout') {
        const body = await readJson(request);
        const product = products[body.productId];
        if (!product) {
          writeJson(response, 404, { error: 'Unknown product.' });
          return;
        }

        const payload = buildPayload(product, body.productId, body.playerId, body.metadata);
        const paymentLink = await createMakePayPaymentLink(env, payload, fetchImpl);
        writeJson(response, 200, paymentLink);
        return;
      }

      if (request.method === 'GET' && url.pathname.startsWith('/entitlements/')) {
        const playerId = decodeURIComponent(url.pathname.slice('/entitlements/'.length));
        writeJson(response, 200, { entitlements: entitlementStore.get(playerId) || [] });
        return;
      }

      if (request.method === 'POST' && url.pathname === '/makepay/webhooks') {
        const rawBody = await readText(request);
        const valid = verifyMakePayWebhook(rawBody, request.headers['x-makepay-signature'], env.MAKEPAY_WEBHOOK_SECRET);
        if (!valid) {
          writeJson(response, 401, { error: 'Invalid MakePay signature.' });
          return;
        }

        recordEntitlement(JSON.parse(rawBody || '{}'));
        writeJson(response, 202, { received: true });
        return;
      }

      writeJson(response, 404, { error: 'Not found.' });
    } catch (error) {
      writeJson(response, 500, { error: error.message });
    }
  });
}

export function recordEntitlement(event) {
  const metadata = event.metadata || event.data?.metadata || event.paymentLink?.metadata || {};
  if (!metadata.playerId || !metadata.entitlement) {
    return false;
  }

  const current = entitlementStore.get(metadata.playerId) || [];
  if (!current.includes(metadata.entitlement)) {
    current.push(metadata.entitlement);
  }
  entitlementStore.set(metadata.playerId, current);
  return true;
}

async function readJson(request) {
  const text = await readText(request);
  return text ? JSON.parse(text) : {};
}

async function readText(request) {
  const chunks = [];
  for await (const chunk of request) {
    chunks.push(chunk);
  }

  return Buffer.concat(chunks).toString('utf8');
}

function writeJson(response, statusCode, body) {
  response.writeHead(statusCode, { 'content-type': 'application/json' });
  response.end(JSON.stringify(body));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT || 8787);
  createRelayServer().listen(port, () => {
    console.log(`MakePay GameMaker relay listening on :${port}`);
  });
}

