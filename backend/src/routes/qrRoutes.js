import express from 'express';
import QRCode from 'qrcode';
import Production from '../models/Production.js';
import QualityInspection from '../models/QualityInspection.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// GET /api/qr/public-latest (public consumer traceability sample without auth)
router.get('/public-latest', async (req, res) => {
  try {
    const batch = await Production.findOne({ status: { $in: ['completed', 'quality_check', 'in_progress'] } })
      .populate('product', 'name productCode unitPrice manufacturingVillage materialsRequired')
      .sort({ createdAt: -1 });

    if (!batch) {
      return res.status(404).json({ message: 'No production batches available yet' });
    }

    const latestQc = await QualityInspection.findOne({ production: batch._id }).sort({ inspectedAt: -1 });
    return res.json({
      qrCodeId: batch.qrCodeId,
      batchNumber: batch.batchNumber,
      productName: batch.product?.name,
      productId: batch.product?.productCode,
      unitPrice: batch.product?.unitPrice,
      manufacturingVillage: batch.manufacturingVillage,
      artisanGroup: batch.artisanGroupName,
      manufacturingDate: batch.startDate,
      materialsUsed:
        batch.materialsConsumed?.length > 0
          ? batch.materialsConsumed
          : (batch.product?.materialsRequired || []).map((m) => ({
              materialName: m.materialName,
              quantity: m.quantityPerUnit * batch.targetQuantity,
              unit: m.unit,
            })),
      qualityVerificationStatus: latestQc ? latestQc.status : 'pending_inspection',
      batchStatus: batch.status,
      targetQuantity: batch.targetQuantity,
      completedQuantity: batch.completedQuantity,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/qr/public/:code (public consumer traceability lookup for scanned QR codes)
router.get('/public/:code', async (req, res) => {
  try {
    const code = decodeURIComponent(req.params.code).trim();
    const batch = await Production.findOne({
      $or: [
        { qrCodeId: { $regex: `^${code}$`, $options: 'i' } },
        { batchNumber: { $regex: `^${code}$`, $options: 'i' } },
      ],
    }).populate('product', 'name productCode unitPrice manufacturingVillage materialsRequired');

    if (!batch) {
      return res.status(404).json({ message: `No production batch found for "${code}"` });
    }

    const latestQc = await QualityInspection.findOne({ production: batch._id }).sort({ inspectedAt: -1 });
    return res.json({
      qrCodeId: batch.qrCodeId,
      batchNumber: batch.batchNumber,
      productName: batch.product?.name,
      productId: batch.product?.productCode,
      unitPrice: batch.product?.unitPrice,
      manufacturingVillage: batch.manufacturingVillage,
      artisanGroup: batch.artisanGroupName,
      manufacturingDate: batch.startDate,
      materialsUsed:
        batch.materialsConsumed?.length > 0
          ? batch.materialsConsumed
          : (batch.product?.materialsRequired || []).map((m) => ({
              materialName: m.materialName,
              quantity: m.quantityPerUnit * batch.targetQuantity,
              unit: m.unit,
            })),
      qualityVerificationStatus: latestQc ? latestQc.status : 'pending_inspection',
      batchStatus: batch.status,
      targetQuantity: batch.targetQuantity,
      completedQuantity: batch.completedQuantity,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/qr/batches (list batches with QR metadata)
router.get('/batches', protect, async (req, res) => {
  try {
    const batches = await Production.find()
      .populate('product', 'name productCode unitPrice manufacturingVillage materialsRequired')
      .populate('assignedArtisans', 'artisanId name village')
      .sort({ createdAt: -1 });

    const inspections = await QualityInspection.find().sort({ inspectedAt: -1 });
    const qcMap = new Map();
    for (const qc of inspections) {
      if (!qcMap.has(qc.production.toString())) {
        qcMap.set(qc.production.toString(), qc);
      }
    }

    const result = await Promise.all(
      batches.map(async (b) => {
        const latestQc = qcMap.get(b._id.toString());
        const qrDataUrl = await QRCode.toDataURL(b.qrCodeId, {
          width: 220,
          margin: 2,
          color: { dark: '#3E2C1E', light: '#FAF6F0' },
        });

        return {
          _id: b._id,
          batchNumber: b.batchNumber,
          qrCodeId: b.qrCodeId,
          qrDataUrl,
          productName: b.product?.name || 'Handmade Bag',
          productId: b.product?.productCode || 'PRD-001',
          manufacturingVillage: b.manufacturingVillage,
          artisanGroup: b.artisanGroupName,
          artisans: b.assignedArtisans.map((a) => `${a.name} (${a.artisanId})`),
          manufacturingDate: b.startDate,
          materialsUsed:
            b.materialsConsumed?.length > 0
              ? b.materialsConsumed.map((m) => `${m.materialName} (${m.quantity} ${m.unit})`)
              : (b.product?.materialsRequired || []).map(
                  (m) => `${m.materialName} (${m.quantityPerUnit} ${m.unit}/unit)`
                ),
          qualityStatus: latestQc ? latestQc.status : 'pending_inspection',
          qualityNotes: latestQc?.notes || '',
          batchStatus: b.status,
          targetQuantity: b.targetQuantity,
          completedQuantity: b.completedQuantity,
        };
      })
    );

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/qr/:code (lookup by qrCodeId or batchNumber)
router.get('/:code', protect, async (req, res) => {
  try {
    const code = decodeURIComponent(req.params.code).trim();
    const batch = await Production.findOne({
      $or: [
        { qrCodeId: { $regex: `^${code}$`, $options: 'i' } },
        { batchNumber: { $regex: `^${code}$`, $options: 'i' } },
      ],
    })
      .populate('product')
      .populate('assignedArtisans', 'artisanId name village craftGroup');

    if (!batch) {
      return res.status(404).json({ message: `No production batch found for QR/Batch code "${code}"` });
    }

    const latestQc = await QualityInspection.findOne({ production: batch._id }).sort({
      inspectedAt: -1,
    });
    const qrDataUrl = await QRCode.toDataURL(batch.qrCodeId, {
      width: 240,
      margin: 2,
      color: { dark: '#3E2C1E', light: '#FAF6F0' },
    });

    res.json({
      qrCodeId: batch.qrCodeId,
      qrDataUrl,
      batchNumber: batch.batchNumber,
      productName: batch.product?.name,
      productId: batch.product?.productCode,
      unitPrice: batch.product?.unitPrice,
      manufacturingVillage: batch.manufacturingVillage,
      artisanGroup: batch.artisanGroupName,
      artisans: batch.assignedArtisans,
      manufacturingDate: batch.startDate,
      completedDate: batch.completedDate,
      materialsUsed:
        batch.materialsConsumed?.length > 0
          ? batch.materialsConsumed
          : (batch.product?.materialsRequired || []).map((m) => ({
              materialName: m.materialName,
              quantity: m.quantityPerUnit * batch.targetQuantity,
              unit: m.unit,
            })),
      qualityVerificationStatus: latestQc ? latestQc.status : 'pending_inspection',
      qualityInspectionCode: latestQc?.inspectionCode || null,
      qualityInspectedAt: latestQc?.inspectedAt || null,
      batchStatus: batch.status,
      targetQuantity: batch.targetQuantity,
      completedQuantity: batch.completedQuantity,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
