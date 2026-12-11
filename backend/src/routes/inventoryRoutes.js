import express from 'express';
import Inventory from '../models/Inventory.js';
import Material from '../models/Material.js';
import { protect, authorize } from '../middleware/auth.js';
import {
  computeUpcomingMaterialRequirements,
  syncLowStockNotifications,
} from '../utils/erpHelpers.js';

const router = express.Router();

// GET /api/inventory
router.get('/', protect, async (req, res) => {
  try {
    const items = await Inventory.find().populate('material').sort({ updatedAt: -1 });
    const requirements = await computeUpcomingMaterialRequirements();
    const reqMap = new Map(requirements.map((r) => [r.materialId, r]));

    const enriched = items.map((inv) => {
      const obj = inv.toObject();
      const forecast = inv.material ? reqMap.get(inv.material._id.toString()) : null;
      return {
        ...obj,
        isLowStock: inv.material ? inv.currentStock <= inv.material.reorderLevel : false,
        upcomingRequirement: forecast || null,
      };
    });

    res.json(enriched);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/inventory/predictions
router.get('/predictions', protect, async (req, res) => {
  try {
    const requirements = await computeUpcomingMaterialRequirements();
    res.json({
      generatedAt: new Date().toISOString(),
      items: requirements,
      shortageCount: requirements.filter((r) => r.shortage > 0).length,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/inventory/purchase
router.post('/purchase', protect, authorize('admin', 'production_manager'), async (req, res) => {
  try {
    const { materialId, quantity, unitCost, supplier, note } = req.body;
    const qty = Number(quantity);
    if (!materialId || !qty || qty <= 0) {
      return res.status(400).json({ message: 'Valid materialId and positive quantity are required' });
    }

    const material = await Material.findById(materialId);
    if (!material) return res.status(404).json({ message: 'Material not found' });

    let inv = await Inventory.findOne({ material: materialId });
    if (!inv) {
      inv = new Inventory({ material: materialId, currentStock: 0 });
    }

    const costPerUnit = unitCost !== undefined ? Number(unitCost) : material.unitCost;
    inv.currentStock = Number((inv.currentStock + qty).toFixed(2));
    inv.lastRestockedAt = new Date();
    inv.purchaseHistory.push({
      quantity: qty,
      unitCost: costPerUnit,
      totalCost: Number((qty * costPerUnit).toFixed(2)),
      supplier: supplier || material.supplierName || 'Local Cooperative',
      purchasedAt: new Date(),
      note: note || 'Stock purchase recorded',
      recordedBy: req.user._id,
    });

    await inv.save();
    await syncLowStockNotifications();

    const populated = await Inventory.findById(inv._id).populate('material');
    res.json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/inventory/consume
router.post('/consume', protect, authorize('admin', 'production_manager'), async (req, res) => {
  try {
    const { materialId, quantity, productionBatch, note } = req.body;
    const qty = Number(quantity);
    if (!materialId || !qty || qty <= 0) {
      return res.status(400).json({ message: 'Valid materialId and positive quantity are required' });
    }

    const inv = await Inventory.findOne({ material: materialId }).populate('material');
    if (!inv) return res.status(404).json({ message: 'Inventory record not found' });

    inv.currentStock = Number(Math.max(0, inv.currentStock - qty).toFixed(2));
    inv.consumptionHistory.push({
      quantity: qty,
      productionBatch: productionBatch || 'MANUAL-ADJ',
      consumedAt: new Date(),
      note: note || 'Manual material consumption',
    });

    await inv.save();
    await syncLowStockNotifications();
    res.json(inv);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
