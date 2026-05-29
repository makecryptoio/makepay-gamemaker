function makepay_get_entitlements() {
    if (!variable_global_exists("__makepay")) {
        show_debug_message("MakePay is not initialized.");
        return -1;
    }

    var headers = ds_map_create();
    var request_id = http_request(
        global.__makepay.relay_url + "/entitlements/" + string(global.__makepay.player_id),
        "GET",
        headers,
        ""
    );
    ds_map_destroy(headers);

    ds_map_add(global.__makepay.requests, request_id, "entitlements");
    return request_id;
}

