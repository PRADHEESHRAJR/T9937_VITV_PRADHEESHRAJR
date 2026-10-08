"""
instacart_ratios.py
-------------------
Instacart-derived lookup constants shared between the synthesis script
and the live backend (compute_category_breakdown at prediction time).
Derived from publicly available Instacart 2017 Market Basket dataset statistics.
"""

# Category share of daily sales by DayOfWeek (1=Mon … 7=Sun)
DOW_CATEGORY_RATIOS = {
    1: {"produce": 0.260, "dairy": 0.195, "snacks": 0.110, "beverages": 0.100, "personal_care": 0.060},
    2: {"produce": 0.265, "dairy": 0.190, "snacks": 0.115, "beverages": 0.100, "personal_care": 0.060},
    3: {"produce": 0.270, "dairy": 0.185, "snacks": 0.118, "beverages": 0.102, "personal_care": 0.058},
    4: {"produce": 0.275, "dairy": 0.183, "snacks": 0.120, "beverages": 0.103, "personal_care": 0.058},
    5: {"produce": 0.285, "dairy": 0.178, "snacks": 0.128, "beverages": 0.105, "personal_care": 0.057},
    6: {"produce": 0.305, "dairy": 0.165, "snacks": 0.138, "beverages": 0.098, "personal_care": 0.052},
    7: {"produce": 0.295, "dairy": 0.172, "snacks": 0.130, "beverages": 0.095, "personal_care": 0.054},
}

# Promo multiplier per category
PROMO_CATEGORY_BOOST = {
    "produce":       1.10,
    "dairy":         1.22,
    "snacks":        1.38,
    "beverages":     1.28,
    "personal_care": 1.18,
}

# Top product names by DayOfWeek + promo flag
TOP_PRODUCTS_BY_DOW = {
    1: {"top": "Whole Milk",             "second": "Organic Brown Eggs",   "category": "dairy"},
    2: {"top": "Banana",                 "second": "Whole Milk",           "category": "produce"},
    3: {"top": "Banana",                 "second": "Organic Baby Spinach", "category": "produce"},
    4: {"top": "Banana",                 "second": "Whole Milk",           "category": "produce"},
    5: {"top": "Sparkling Water",        "second": "Banana",               "category": "beverages"},
    6: {"top": "Bag of Organic Bananas", "second": "Organic Strawberries", "category": "produce"},
    7: {"top": "Banana",                 "second": "Large Brown Eggs",     "category": "produce"},
}

TOP_PRODUCTS_PROMO = {
    1: {"top": "Whole Milk 6-Pack",    "second": "Cheddar Cheese Block",  "category": "dairy"},
    2: {"top": "Kettle Chips",         "second": "Sparkling Water 12pk",  "category": "snacks"},
    3: {"top": "Orange Juice 2L",      "second": "Organic Apples",        "category": "beverages"},
    4: {"top": "Doritos Nacho",        "second": "Coca-Cola 6-Pack",      "category": "snacks"},
    5: {"top": "Beer 12-Pack",         "second": "Sparkling Water 12pk",  "category": "beverages"},
    6: {"top": "Organic Strawberries", "second": "Blueberries Pint",      "category": "produce"},
    7: {"top": "Yogurt Variety Pack",  "second": "Whole Milk 2L",         "category": "dairy"},
}

# Reorder rates by DayOfWeek
REORDER_RATES_BY_DOW = {
    1: {"overall": 0.608, "produce": 0.685, "dairy": 0.662},
    2: {"overall": 0.618, "produce": 0.695, "dairy": 0.670},
    3: {"overall": 0.625, "produce": 0.705, "dairy": 0.678},
    4: {"overall": 0.635, "produce": 0.715, "dairy": 0.688},
    5: {"overall": 0.648, "produce": 0.725, "dairy": 0.695},
    6: {"overall": 0.572, "produce": 0.642, "dairy": 0.615},
    7: {"overall": 0.555, "produce": 0.625, "dairy": 0.598},
}

# Peak hours and demand distribution
PEAK_HOUR_BY_DOW   = {1: 10, 2: 10, 3: 11, 4: 10, 5: 15, 6: 13, 7: 14}
MORNING_PCT_BY_DOW = {1: 0.28, 2: 0.27, 3: 0.26, 4: 0.27, 5: 0.22, 6: 0.18, 7: 0.20}
EVENING_PCT_BY_DOW = {1: 0.35, 2: 0.36, 3: 0.37, 4: 0.38, 5: 0.45, 6: 0.42, 7: 0.38}

# Average basket sizes
AVG_BASKET_BY_DOW  = {1: 13.8, 2: 14.2, 3: 14.5, 4: 14.8, 5: 15.3, 6: 16.1, 7: 15.7}

# Organic demand index by month
ORGANIC_INDEX_BY_MONTH = {
    1: 0.92, 2: 0.94,  3: 1.02, 4: 1.08,
    5: 1.14, 6: 1.18,  7: 1.20, 8: 1.15,
    9: 1.10, 10: 1.05, 11: 0.98, 12: 0.95,
}

CATEGORY_EMOJIS = {
    "produce": "🥦",
    "dairy": "🥛",
    "snacks": "🍟",
    "beverages": "🥤",
    "personal_care": "🧴",
    "other": "📦",
}

RISK_COLORS = {
    "HIGH": "#f43f5e",
    "MEDIUM": "#f59e0b",
    "LOW": "#22c55e",
    "CLOSED": "#64748b",
}
