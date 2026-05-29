function makepay_handle_http(async_map) {
    if (!variable_global_exists("__makepay")) {
        return undefined;
    }

    var request_id = async_map[? "id"];
    if (!ds_map_exists(global.__makepay.requests, request_id)) {
        return undefined;
    }

    var request_type = global.__makepay.requests[? request_id];
    ds_map_delete(global.__makepay.requests, request_id);

    var status = async_map[? "http_status"];
    var response_text = async_map[? "result"];
    var response_data = {};
    if (is_string(response_text) && string_length(response_text) > 0) {
        response_data = json_parse(response_text);
    }

    return {
        type: request_type,
        ok: status >= 200 && status < 300,
        status: status,
        data: response_data
    };
}

