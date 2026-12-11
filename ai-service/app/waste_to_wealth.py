from typing import List, Dict, Any


WASTE_RULES = {
    "cotton": {
        "sourceMaterial": "Leftover Cotton Canvas & Trimmings",
        "estimatedScrapRate": "8-12% cutting offcuts per batch",
        "upcycledProducts": [
            {"name": "Small Coin Purses", "sellingPrice": 90, "artisanTimeMins": 20},
            {"name": "Fabric Keychains", "sellingPrice": 45, "artisanTimeMins": 10},
            {"name": "Small Gift Bags", "sellingPrice": 120, "artisanTimeMins": 25},
        ],
        "impactNote": "Converts cotton cutting scraps into high-margin zero-waste accessories.",
    },
    "jute": {
        "sourceMaterial": "Jute Selvedge Strips & Short Offcuts",
        "estimatedScrapRate": "6-10% loom trimmings",
        "upcycledProducts": [
            {"name": "Braided Jute Coasters (Set of 4)", "sellingPrice": 140, "artisanTimeMins": 30},
            {"name": "Mini Plant Pot Sleeves", "sellingPrice": 110, "artisanTimeMins": 25},
            {"name": "Eco Bottle Holders", "sellingPrice": 130, "artisanTimeMins": 25},
        ],
        "impactNote": "Prevents biodegradable jute fiber trimmings from going to compost prematurely.",
    },
    "thread": {
        "sourceMaterial": "Remaining Silk Embroidery Thread Spools",
        "estimatedScrapRate": "10-15% short ends",
        "upcycledProducts": [
            {"name": "Handcrafted Tassel Keychains", "sellingPrice": 60, "artisanTimeMins": 12},
            {"name": "Embroidered Bag Charms", "sellingPrice": 85, "artisanTimeMins": 18},
        ],
        "impactNote": "Turns multi-color thread remnants into vibrant bag add-ons.",
    },
    "dye": {
        "sourceMaterial": "Second-Bath Natural Herbal Dye",
        "estimatedScrapRate": "Residual mild pigment bath",
        "upcycledProducts": [
            {"name": "Pastel Tie-Dye Gift Tags", "sellingPrice": 30, "artisanTimeMins": 8},
            {"name": "Pastel Handkerchief Pouches", "sellingPrice": 95, "artisanTimeMins": 20},
        ],
        "impactNote": "Maximizes natural indigo/madder bath usage before safe agricultural disposal.",
    },
}


def recommend_waste_to_wealth(materials: List[Dict[str, Any]], total_completed_bags: int) -> Dict[str, Any]:
    recommendations = []
    seen_keys = set()

    for mat in materials:
        name_l = mat.get("name", "").lower()
        for key, rule in WASTE_RULES.items():
            if key in name_l and key not in seen_keys:
                seen_keys.add(key)
                est_scraps_units = max(12, round(max(total_completed_bags, 40) * 0.15))
                avg_price = sum(p["sellingPrice"] for p in rule["upcycledProducts"]) / len(rule["upcycledProducts"])
                recommendations.append(
                    {
                        "materialName": mat.get("name"),
                        "sourceMaterial": rule["sourceMaterial"],
                        "estimatedScrapRate": rule["estimatedScrapRate"],
                        "potentialUpcycledUnits": est_scraps_units,
                        "estimatedExtraRevenue": round(est_scraps_units * avg_price),
                        "upcycledProducts": rule["upcycledProducts"],
                        "impactNote": rule["impactNote"],
                    }
                )

    total_extra_revenue = sum(r["estimatedExtraRevenue"] for r in recommendations)
    return {
        "sustainabilityScore": "92% Zero-Waste Potential",
        "totalCompletedBagsAnalyzed": total_completed_bags,
        "estimatedAdditionalMonthlyRevenue": total_extra_revenue,
        "recommendations": recommendations,
    }
