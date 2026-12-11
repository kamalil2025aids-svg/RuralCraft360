from typing import List, Dict, Any


def analyze_inventory_risks(materials: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Evaluates current raw material stock against upcoming order BOM requirements
    and produces structured shortage alerts and procurement recommendations.
    """
    alerts = []
    analyzed = []
    total_restock_cost = 0.0

    for item in materials:
        current = float(item.get("currentStock", 0))
        required = float(item.get("requiredStock", 0))
        reorder = float(item.get("reorderLevel", 0))
        unit = item.get("unit", "units")
        unit_cost = float(item.get("unitCost", 0))
        name = item.get("materialName", "Material")

        shortage = round(max(0.0, required - current), 2)
        recommended_order = shortage if shortage > 0 else (round(max(0.0, reorder - current + 10), 2) if current <= reorder else 0.0)
        est_cost = round(recommended_order * unit_cost, 2)

        if shortage > 0:
            risk_level = "critical"
            recommendation = (
                f"Current {name.lower()} stock: {current:g} {unit}. "
                f"Required stock: {required:g} {unit}. "
                f"Recommend purchasing an additional {shortage:g} {unit} immediately."
            )
            alerts.append(
                {
                    "materialName": name,
                    "currentStock": current,
                    "requiredStock": required,
                    "shortage": shortage,
                    "unit": unit,
                    "riskLevel": risk_level,
                    "estimatedCost": round(shortage * unit_cost, 2),
                    "recommendation": recommendation,
                }
            )
        elif current <= reorder:
            risk_level = "warning"
            recommendation = (
                f"{name} is at {current:g} {unit} (below reorder threshold {reorder:g} {unit}). "
                f"Recommend proactive restock of {recommended_order:g} {unit}."
            )
            alerts.append(
                {
                    "materialName": name,
                    "currentStock": current,
                    "requiredStock": required,
                    "shortage": 0,
                    "recommendedRestock": recommended_order,
                    "unit": unit,
                    "riskLevel": risk_level,
                    "estimatedCost": est_cost,
                    "recommendation": recommendation,
                }
            )
        else:
            risk_level = "healthy"
            recommendation = f"Sufficient stock ({current:g} {unit} available vs {required:g} {unit} required)."

        total_restock_cost += round(shortage * unit_cost, 2)
        analyzed.append({**item, "riskLevel": risk_level, "recommendation": recommendation})

    return {
        "source": "FastAPI Smart Inventory Predictor + Live MongoDB Stock",
        "shortageCount": sum(1 for a in alerts if a.get("shortage", 0) > 0),
        "lowStockWarningCount": len(alerts),
        "totalEstimatedShortageCost": round(total_restock_cost, 2),
        "alerts": alerts,
        "materials": analyzed,
    }
