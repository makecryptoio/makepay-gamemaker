# Setup

## 1. Import GML Scripts

Import or copy scripts from `gml/scripts` into your GameMaker project:

- `makepay_init.gml`
- `makepay_create_checkout.gml`
- `makepay_handle_http.gml`
- `makepay_open_checkout.gml`
- `makepay_get_entitlements.gml`

## 2. Run Relay

```bash
npm start
```

Configure MakePay credentials and product catalog:

```bash
MAKEPAY_KEY_ID=...
MAKEPAY_KEY_SECRET=...
MAKEPAY_WEBHOOK_SECRET=...
MAKEPAY_PRODUCTS_JSON='{"supporter_pack":{"title":"Supporter Pack","amount":"4.99","currency":"USD","entitlement":"supporter"}}'
```

## 3. Initialize Game Client

```gml
makepay_init("https://payments.example.com", player_id);
```

## 4. Create Checkout

```gml
makepay_create_checkout("supporter_pack");
```

In the Async - HTTP event:

```gml
var result = makepay_handle_http(async_load);
if (is_struct(result) && result.type == "checkout_created") {
    makepay_open_checkout(result.data.url);
}
```

## 5. Configure Webhook

Point MakePay webhooks at:

```text
https://payments.example.com/makepay/webhooks
```

The relay verifies `X-MakePay-Signature` before recording an entitlement.

