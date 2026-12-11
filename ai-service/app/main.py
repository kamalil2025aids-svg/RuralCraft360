from typing import List, Dict, Any
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.forecasting import generate_demand_forecast
from app.inventory_predictor import analyze_inventory_risks
from app.waste_to_wealth import recommend_waste_to_wealth
from app.voice_nlu import parse_voice_command
from app.quality_analyzer import analyze_product_image

app = FastAPI(
    title="Rural Manufacturing ERP - AI & Voice Service",
    description="Scikit-learn demand forecasting, inventory risk prediction, Tamil/English voice NLU, and OpenCV image pre-checks.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class InventoryPredictionRequest(BaseModel):
    materials: List[Dict[str, Any]]


class WasteRequest(BaseModel):
    materials: List[Dict[str, Any]]
    totalCompletedBags: int = 100


class VoiceParseRequest(BaseModel):
    text: str
    language: str = "ta-IN"


@app.get("/health")
def health():
    return {"status": "ok", "service": "FastAPI AI Service"}


@app.get("/api/ai/demand-forecast")
def demand_forecast(months: int = 3):
    return generate_demand_forecast(months_ahead=months)


@app.post("/api/ai/inventory-prediction")
def inventory_prediction(payload: InventoryPredictionRequest):
    return analyze_inventory_risks(payload.materials)


@app.post("/api/ai/waste-to-wealth")
def waste_to_wealth(payload: WasteRequest):
    return recommend_waste_to_wealth(payload.materials, payload.totalCompletedBags)


@app.post("/api/voice/parse")
def voice_parse(payload: VoiceParseRequest):
    if not payload.text.strip():
        raise HTTPException(status_code=400, detail="Text cannot be empty")
    return parse_voice_command(payload.text, payload.language)


@app.post("/api/quality/analyze-image")
async def quality_analyze_image(file: UploadFile = File(...)):
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Empty image uploaded")
    try:
        return analyze_product_image(content)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid image file: {exc}")
