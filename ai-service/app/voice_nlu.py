import re
from typing import Dict, Any


def parse_voice_command(text: str, language: str = "ta-IN") -> Dict[str, Any]:
    """
    Parses Tamil (Unicode + Tanglish) and English ERP voice commands into
    structured intents and extracted entities.
    """
    raw = text.strip()
    lower = raw.lower()

    # Detect whether Tamil script or Tanglish markers are present
    has_tamil_script = bool(re.search(r"[\u0B80-\u0BFF]", raw))
    tanglish_markers = ["innaiku", "ethana", "evlo", "irukku", "pannu", "sollu", "enna", "vendam"]
    has_tanglish = any(w in lower for w in tanglish_markers)

    reply_language = "ta-IN" if (language == "ta-IN" or has_tamil_script or has_tanglish) else "en-IN"

    # Extract numeric quantity if present
    qty_match = re.search(r"\b(\d{1,4})\b", lower)
    quantity = int(qty_match.group(1)) if qty_match else None

    # Product / material hint extraction (English + Tamil Unicode)
    product_hint = None
    hint_map = [
        ("jute", ["jute", "சணல்"]),
        ("cotton", ["cotton", "பருத்தி"]),
        ("printed", ["printed", "அச்சிடப்பட்ட", "பிரிண்டட்"]),
        ("embroidered", ["embroidered", "எம்பிராய்டரி"]),
        ("gift", ["gift", "பரிசு"]),
        ("sling", ["sling", "ஸ்லிங்"]),
    ]
    for canonical, tokens in hint_map:
        if any(tok in lower for tok in tokens):
            product_hint = canonical
            break

    # Intent matching
    # 1. Create order intent
    if any(
        kw in lower
        for kw in [
            "new order",
            "add order",
            "create order",
            "order add",
            "ஆர்டர் சேர்",
            "ஆர்டர் சேர்க்கவும்",
            "புதிய ஆர்டர்",
        ]
    ):
        return {
            "intent": "create_order",
            "confidence": 0.92,
            "replyLanguage": reply_language,
            "entities": {
                "quantity": quantity or 10,
                "productHint": product_hint or "jute",
            },
        }

    # 2. Check orders
    if any(
        kw in lower
        for kw in ["order", "orders", "ஆர்டர்", "ஆர்டர்கள்", "ethana order"]
    ):
        return {
            "intent": "check_orders",
            "confidence": 0.94,
            "replyLanguage": reply_language,
            "entities": {},
        }

    # 3. Check stock / inventory
    if any(
        kw in lower
        for kw in [
            "stock",
            "inventory",
            "material",
            "ஸ்டாக்",
            "கையிருப்பு",
            "சணல்",
            "பருத்தி",
            "சாயம்",
            "jute",
            "cotton",
            "dye",
            "thread",
            "bamboo",
        ]
    ):
        item_query = ""
        material_map = [
            ("jute", ["jute", "சணல்"]),
            ("cotton", ["cotton", "பருத்தி"]),
            ("dye", ["dye", "சாயம்", "வண்ணம்"]),
            ("thread", ["thread", "நூல்"]),
            ("cord", ["cord", "கயிறு"]),
            ("bamboo", ["bamboo", "மூங்கில்"]),
        ]
        for canonical, tokens in material_map:
            if any(tok in lower for tok in tokens):
                item_query = canonical
                break
        return {
            "intent": "check_stock",
            "confidence": 0.93,
            "replyLanguage": reply_language,
            "entities": {"itemQuery": item_query},
        }

    # 4. Attendance
    if any(
        kw in lower
        for kw in ["attendance", "present", "absent", "வருகை", "வருகைப் பதிவு", "ஆஜர்"]
    ):
        return {
            "intent": "check_attendance",
            "confidence": 0.93,
            "replyLanguage": reply_language,
            "entities": {},
        }

    # 5. Pending payments
    if any(
        kw in lower
        for kw in [
            "payment",
            "payments",
            "salary",
            "wage",
            "earnings",
            "ஊதியம்",
            "சம்பளம்",
            "நிலுவை",
            "பணம்",
        ]
    ):
        return {
            "intent": "check_payments",
            "confidence": 0.92,
            "replyLanguage": reply_language,
            "entities": {},
        }

    # 6. Production status
    if any(
        kw in lower
        for kw in ["production", "batch", "status", "உற்பத்தி", "தயாரிப்பு", "நிலை"]
    ):
        return {
            "intent": "check_production",
            "confidence": 0.90,
            "replyLanguage": reply_language,
            "entities": {},
        }

    return {
        "intent": "help",
        "confidence": 0.5,
        "replyLanguage": reply_language,
        "entities": {},
    }
