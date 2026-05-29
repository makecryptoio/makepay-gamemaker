function makepay_open_checkout(checkout_url) {
    if (is_string(checkout_url) && string_length(checkout_url) > 0) {
        url_open(checkout_url);
        return true;
    }

    return false;
}

