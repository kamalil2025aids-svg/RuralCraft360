import express from 'express';
import Material from '../models/Material.js';
import Inventory from '../models/Inventory.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// GET /api/materials
router.get('/', protect, async (req, res) => {
  try {
    const materials = await Material.find().sort({ materialCode: 1 });
    res.json(materials);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/materials
router.post('/', protect, authorize('admin', 'production_manager'), async (req, res) => {
  try {
    const {
      name,
      category,
      unit,
      unitCost,
      reorderLevel,
      supplierName,
      supplierPhone,
      initialStock = 0,
      wasteReuseIdeas = [],
    } = req.body;

    if (!name || !unit || unitCost === undefined || reorderLevel === undefined) {
      return res.status(400).json({ message: 'Name, unit, unitCost, and reorderLevel are required' });
    }

    const count = await Material.countDocuments();
    const materialCode = `MAT-${String(count + 1).padStart(3, '0')}`;

    const material = await Material.create({
      materialCode,
      name,
      category: category || 'fabric',
      unit,
      unitCost: Number(unitCost),
      reorderLevel: Number(reorderLevel),
      supplierName: supplierName || '',
      supplierPhone: supplierPhone || '',
      wasteReuseIdeas,
    });

    await Inventory.create({
      material: material._id,
      currentStock: Number(initialStock) || 0,
      purchaseHistory:
        Number(initialStock) > 0
          ? [
              {
                quantity: Number(initialStock),
                unitCost: Number(unitCost),
                totalCost: Number(initialStock) * Number(unitCost),
                supplier: supplierName || 'Initial Stock',
                note: 'Opening stock',
                recordedBy: req.user._id,
              },
            ]
          : [],
    });

    res.status(201).json(material);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
