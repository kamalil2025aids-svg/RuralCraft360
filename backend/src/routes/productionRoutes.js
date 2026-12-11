import express from 'express';
import Production from '../models/Production.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Notification from '../models/Notification.js';
import { protect, authorize } from '../middleware/auth.js';
import { deductMaterialsForProduction } from '../utils/erpHelpers.js';

const router = express.Router();

// GET /api/production
router.get('/', protect, async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.status = status;

    // If artisan role, optionally filter or still allow viewing assigned tasks first
    let batches = await Production.find(filter)
      .populate('product', 'name productCode unitPrice laborRatePerUnit manufacturingVillage')
      .populate('order', 'orderNumber status dueDate')
      .populate('assignedArtisans', 'artisanId name village skills')
      .sort({ createdAt: -1 });

    if (req.user.role === 'artisan' && req.user.artisanRef && req.query.mine === 'true') {
      batches = batches.filter((b) =>
        b.assignedArtisans.some((a) => a._id.toString() === req.user.artisanRef.toString())
      );
    }

    res.json(batches);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/production
router.post('/', protect, authorize('admin', 'production_manager'), async (req, res) => {
  try {
    const {
      productId,
      orderId,
      assignedArtisans = [],
      artisanGroupName,
      manufacturingVillage,
      targetQuantity,
      targetDate,
      status,
      notes,
    } = req.body;

    if (!productId || !targetQuantity || !targetDate) {
      return res.status(400).json({ message: 'Product, target quantity, and target date are required' });
    }

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const count = await Production.countDocuments();
    const batchNumber = `BATCH-2026-${String(count + 101).padStart(3, '0')}`;
    const qrCodeId = `QR-${batchNumber}-${product.productCode}`;

    const prod = await Production.create({
      batchNumber,
      qrCodeId,
      order: orderId || null,
      product: product._id,
      assignedArtisans,
      artisanGroupName: artisanGroupName || `${product.manufacturingVillage} Guild`,
      manufacturingVillage: manufacturingVillage || product.manufacturingVillage,
      targetQuantity: Number(targetQuantity),
      completedQuantity: 0,
      status: status || 'planned',
      targetDate: new Date(targetDate),
      notes: notes || '',
    });

    if (orderId) {
      await Order.findByIdAndUpdate(orderId, {
        $addToSet: { assignedProductions: prod._id },
        status: 'in_production',
      });
    }

    let deductionResult = { warnings: [] };
    if (prod.status === 'in_progress' || prod.status === 'completed') {
      deductionResult = await deductMaterialsForProduction(prod);
    }

    const populated = await Production.findById(prod._id)
      .populate('product')
      .populate('order')
      .populate('assignedArtisans');

    res.status(201).json({ production: populated, materialWarnings: deductionResult.warnings });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/production/:id
router.put('/:id', protect, async (req, res) => {
  try {
    const prod = await Production.findById(req.params.id);
    if (!prod) return res.status(404).json({ message: 'Production batch not found' });

    const { status, completedQuantity, assignedArtisans, notes, targetDate } = req.body;

    // Artisans can update completedQuantity & status (to in_progress/quality_check) on their assigned batches
    if (req.user.role === 'artisan') {
      const isAssigned =
        req.user.artisanRef &&
        prod.assignedArtisans.some((a) => a.toString() === req.user.artisanRef.toString());
      if (!isAssigned) {
        return res.status(403).json({ message: 'You can only update batches assigned to you' });
      }
    }

    if (completedQuantity !== undefined) {
      prod.completedQuantity = Math.min(prod.targetQuantity, Math.max(0, Number(completedQuantity)));
    }
    if (status) prod.status = status;
    if (assignedArtisans && req.user.role !== 'artisan') prod.assignedArtisans = assignedArtisans;
    if (notes !== undefined) prod.notes = notes;
    if (targetDate && req.user.role !== 'artisan') prod.targetDate = new Date(targetDate);

    if (prod.status === 'completed') {
      prod.completedDate = prod.completedDate || new Date();
      if (prod.completedQuantity < prod.targetQuantity) {
        prod.completedQuantity = prod.targetQuantity;
      }
    }

    await prod.save();

    let deductionResult = { warnings: [] };
    if (['in_progress', 'quality_check', 'completed'].includes(prod.status) && !prod.materialsDeducted) {
      deductionResult = await deductMaterialsForProduction(prod);
    }

    // Update linked order status if needed
    if (prod.order) {
      if (prod.status === 'quality_check') {
        await Order.findByIdAndUpdate(prod.order, { status: 'quality_check' });
      } else if (prod.status === 'completed') {
        await Order.findByIdAndUpdate(prod.order, { status: 'completed' });
        await Notification.create({
          title: `Batch Completed: ${prod.batchNumber}`,
          message: `Completed ${prod.completedQuantity} units for batch ${prod.batchNumber}.`,
          type: 'production',
          severity: 'info',
          relatedEntity: { kind: 'Production', id: prod._id.toString() },
        });
      }
    }

    const populated = await Production.findById(prod._id)
      .populate('product')
      .populate('order')
      .populate('assignedArtisans');

    res.json({ production: populated, materialWarnings: deductionResult.warnings });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
