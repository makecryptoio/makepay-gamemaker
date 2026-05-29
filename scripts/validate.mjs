import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const requiredFiles = [
  'README.md',
  'package.json',
  'server/makepay.js',
  'server/relay.js',
  'gml/scripts/makepay_init.gml',
  'gml/scripts/makepay_create_checkout.gml',
  'gml/scripts/makepay_handle_http.gml',
  'gml/scripts/makepay_open_checkout.gml',
  'gml/scripts/makepay_get_entitlements.gml',
  'test/integration.test.js',
  'docs/SETUP.md',
  'docs/ROADMAP.md',
  'docs/REPOSITORY_PROTECTION.md',
  'SECURITY.md',
  'CONTRIBUTING.md',
  'LICENSE',
  '.github/workflows/validate.yml',
  '.github/dependabot.yml',
];

const forbidden = [
  new RegExp('Jo' + 'zef', 'i'),
  new RegExp('orange' + 'btc', 'i'),
  new RegExp('vcp' + '_[A-Za-z0-9]+'),
  new RegExp('sbp' + '_[A-Za-z0-9]+'),
  new RegExp('Payments' + '2025'),
];

function fail(message) {
  console.error(`validate: ${message}`);
  process.exitCode = 1;
}

function walk(dir) {
  const entries = [];
  for (const name of readdirSync(dir)) {
    if (['.git', 'node_modules'].includes(name)) {
      continue;
    }

    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) {
      entries.push(...walk(path));
    } else {
      entries.push(path);
    }
  }
  return entries;
}

for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) {
    fail(`missing ${file}`);
  }
}

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
if (pkg.name !== '@makepay/gamemaker') {
  fail('unexpected package name');
}

const gml = readFileSync(join(root, 'gml/scripts/makepay_create_checkout.gml'), 'utf8');
for (const expected of ['http_request', 'json_stringify', '/checkout', 'productId']) {
  if (!gml.includes(expected)) {
    fail(`makepay_create_checkout.gml missing ${expected}`);
  }
}

const handler = readFileSync(join(root, 'gml/scripts/makepay_handle_http.gml'), 'utf8');
for (const expected of ['async_map', 'http_status', 'json_parse']) {
  if (!handler.includes(expected)) {
    fail(`makepay_handle_http.gml missing ${expected}`);
  }
}

const relay = readFileSync(join(root, 'server/relay.js'), 'utf8');
for (const expected of ['/checkout', '/makepay/webhooks', 'verifyMakePayWebhook', 'MAKEPAY_PRODUCTS_JSON']) {
  if (!relay.includes(expected)) {
    fail(`server/relay.js missing ${expected}`);
  }
}

const makepay = readFileSync(join(root, 'server/makepay.js'), 'utf8');
for (const expected of ['X-MakeCrypto-Key-Id', 'X-MakeCrypto-Key-Secret', '/api/partner/v1/makepay/payment-links', 'createHmac']) {
  if (!makepay.includes(expected)) {
    fail(`server/makepay.js missing ${expected}`);
  }
}

for (const path of walk(root)) {
  const rel = relative(root, path);
  const content = readFileSync(path, 'utf8');
  for (const pattern of forbidden) {
    if (pattern.test(content)) {
      fail(`${rel} contains forbidden pattern ${pattern}`);
    }
  }
}

if (process.exitCode) {
  process.exit();
}

console.log('validate: GameMaker integration metadata and safety checks passed');

