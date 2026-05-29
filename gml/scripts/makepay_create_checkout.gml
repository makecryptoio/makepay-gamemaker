function makepay_create_checkout(product_id, metadata) {
    if (!variable_global_exists("__makepay")) {
        show_debug_message("MakePay is not initialized.");
        return -1;
    }

    var headers = ds_map_create();
    ds_map_add(headers, "content-type", "application/json");

    var body = {
        productId: product_id,
        playerId: global.__makepay.player_id,
        metadata: is_undefined(metadata) ? {} : metadata
    };

    var request_id = http_request(
        global.__makepay.relay_url + "/checkout",
        "POST",
        headers,
        json_stringify(body)
    );
    ds_map_destroy(headers);

    ds_map_add(global.__makepay.requests, request_id, "checkout_created");
    return request_id;
}

