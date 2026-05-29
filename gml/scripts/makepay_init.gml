function makepay_init(relay_url, player_id) {
    if (variable_global_exists("__makepay") && ds_exists(global.__makepay.requests, ds_type_map)) {
        ds_map_destroy(global.__makepay.requests);
    }

    var normalized_url = string(relay_url);
    while (string_length(normalized_url) > 0 && string_char_at(normalized_url, string_length(normalized_url)) == "/") {
        normalized_url = string_delete(normalized_url, string_length(normalized_url), 1);
    }

    global.__makepay = {
        relay_url: normalized_url,
        player_id: player_id,
        requests: ds_map_create()
    };
}
