import express from 'express';
import Product from '../models/Product.js';
import Material from '../models/Material.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// GET /api/products
router.get('/', protect, async (req, res) => {
  try {
    const products = await Product.find()
      .populate('materialsRequired.material', 'name unit unitCost')
      .sort({ productCode: 1 });
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/products
router.post('/', protect, authorize('admin', 'production_manager'), async (req, res) => {
  try {
    const {
      name,
      category,
      unitPrice,
      laborRatePerUnit,
      craftTimeHours,
      description,
      imageUrl,
      manufacturingVillage,
      materialsRequired = [],
    } = req.body;

    if (!name || !unitPrice) {
      return res.status(400).json({ message: 'Product name and unit price are required' });
    }

    const count = await Product.countDocuments();
    const productCode = `PRD-${String(count + 1).padStart(3, '0')}`;

    const resolvedMaterials = [];
    for (const reqMat of materialsRequired) {
      const mat = await Material.findById(reqMat.material);
      if (mat) {
        resolvedMaterials.push({
          material: mat._id,
          materialName: mat.name,
          quantityPerUnit: Number(reqMat.quantityPerUnit),
          unit: mat.unit,
        });
      }
    }

    const product = await Product.create({
      productCode,
      name,
      category: category || 'Handmade Eco-Friendly Bags',
      unitPrice: Number(unitPrice),
      laborRatePerUnit: Number(laborRatePerUnit || Math.round(unitPrice * 0.25)),
      craftTimeHours: Number(craftTimeHours || 1.5),
      description: description || '',
      imageUrl: imageUrl || '',
      manufacturingVillage: manufacturingVillage || 'Chettinad Cluster',
      materialsRequired: resolvedMaterials,
    });

    res.status(201).json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/products/:id
router.put('/:id', protect, authorize('admin', 'production_manager'), async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
