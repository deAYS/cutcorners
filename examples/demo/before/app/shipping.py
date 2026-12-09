RATES = {"US": 4.99, "EU": 7.50}


def shipping_rate(address):
    return RATES[address.country]
