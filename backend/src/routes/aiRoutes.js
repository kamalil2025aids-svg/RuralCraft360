import express from 'express';
import { protect } from '../middleware/auth.js';
import { computeUpcomingMaterialRequirements } from '../utils/erpHelpers.js';
import Inventory from '../models/Inventory.js';
import Production from '../models/Production.js';

const router = express.Router();
const AI_URL = () => process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';

// GET /api/ai/demand-forecast
router.get('/demand-forecast', protect, async (req, res) => {
  try {
    const months = Number(req.query.months) || 3;
    const response = await fetch(`${AI_URL()}/api/ai/demand-forecast?months=${months}`);
    if (!response.ok) {
      const txt = await response.text();
      return res.status(502).json({ message: `AI Service error: ${txt}` });
    }
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(503).json({
      message: 'Python FastAPI AI service is currently unavailable. Please ensure uvicorn is running on port 8000.',
      detail: error.message,
    });
  }
});

// GET /api/ai/inventory-prediction
router.get('/inventory-prediction', protect, async (req, res) => {
  try {
    const requirements = await computeUpcomingMaterialRequirements();
    // Send live DB snapshot to FastAPI for structured risk analysis & recommendations
    try {
      const response = await fetch(`${AI_URL()}/api/ai/inventory-prediction`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ materials: requirements }),
      });
      if (response.ok) {
        const aiData = await response.json();
        return res.json(aiData);
      }
    } catch {
      // Fallback if FastAPI is offline: still return authentic DB calculation
    }

    res.json({
      source: 'mongodb_live_fallback',
      generatedAt: new Date().toISOString(),
      alerts: requirements.filter((r) => r.shortage > 0),
      materials: requirements,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/ai/waste-to-wealth
router.get('/waste-to-wealth', protect, async (req, res) => {
  try {
    const [inventories, productions] = await Promise.all([
      Inventory.find().populate('material'),
      Production.find({ status: { $in: ['in_progress', 'completed'] } }).populate('product', 'name'),
    ]);

    const materialsPayload = inventories
      .filter((i) => i.material)
      .map((i) => ({
        name: i.material.name,
        category: i.material.category,
        unit: i.material.unit,
        currentStock: i.currentStock,
        recyclableOffcut: i.material.recyclableOffcut,
        wasteReuseIdeas: i.material.wasteReuseIdeas || [],
      }));

    const completedUnits = productions.reduce((s, p) => s + p.completedQuantity, 0);

    const response = await fetch(`${AI_URL()}/api/ai/waste-to-wealth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        materials: materialsPayload,
        totalCompletedBags: completedUnits,
      }),
    });

    if (!response.ok) {
      return res.status(502).json({ message: 'Failed to generate waste-to-wealth recommendations' });
    }
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(503).json({
      message: 'AI service unavailable for waste-to-wealth analysis',
      detail: error.message,
    });
  }
});

export default router;
