import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { verifyMakePayWebhook } from '../server/makepay.js';
import { buildPayload, loadProducts, recordEntitlement } from '../server/relay.js';

test('GML scripts create async HTTP checkout requests', () => {
  const script = readFileSync('gml/scripts/makepay_create_checkout.gml', 'utf8');
  assert.match(script, /http_request/);
  assert.match(script, /json_stringify/);
  assert.match(script, /\/checkout/);
});

test('relay loads product catalog from env JSON', () => {
  const products = loadProducts({
    MAKEPAY_PRODUCTS_JSON: JSON.stringify({
      coins: { title: 'Coins', amount: '2.99', currency: 'USD', entitlement: 'coins:100' },
    }),
  });

  assert.equal(products.coins.amount, '2.99');
});

test('relay builds MakePay payload without trusting client price', () => {
  const payload = buildPayload(
    { title: 'Coins', amount: '2.99', currency: 'USD', entitlement: 'coins:100' },
    'coins',
    'player-1',
    { clientNote: 'hello' },
  );

  assert.equal(payload.amount, '2.99');
  assert.equal(payload.metadata.productId, 'coins');
  assert.equal(payload.metadata.playerId, 'player-1');
});

test('records entitlements from MakePay metadata', () => {
  assert.equal(recordEntitlement({ metadata: { playerId: 'player-2', entitlement: 'supporter' } }), true);
});

test('verifies MakePay webhook signatures', () => {
  const rawBody = '{"metadata":{"playerId":"player-1","entitlement":"supporter"}}';
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHmac('sha256', 'webhook_secret').update(`${timestamp}.${rawBody}`).digest('hex');

  assert.equal(verifyMakePayWebhook(rawBody, `t=${timestamp},v1=${signature}`, 'webhook_secret', timestamp), true);
  assert.equal(verifyMakePayWebhook(rawBody, `t=${timestamp},v1=${signature}`, 'wrong_secret', timestamp), false);
});

