import express from 'express';
import fs from 'fs';
import path from 'path';
import QualityInspection from '../models/QualityInspection.js';
import Production from '../models/Production.js';
import Notification from '../models/Notification.js';
import { protect, authorize } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();
const AI_URL = () => process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';

// GET /api/quality
router.get('/', protect, async (req, res) => {
  try {
    const inspections = await QualityInspection.find()
      .populate('product', 'name productCode imageUrl')
      .populate('production', 'batchNumber qrCodeId manufacturingVillage artisanGroupName')
      .sort({ inspectedAt: -1 });
    res.json(inspections);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/quality/analyze-image (runs FastAPI image pre-check metrics on uploaded photo)
router.post('/analyze-image', protect, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload an image file (JPG, PNG, WEBP)' });
    }

    const imageUrl = `/uploads/${req.file.filename}`;
    let aiPrecheck = {
      performed: false,
      mode: 'manual_prototype',
      disclaimer:
        'AI defect-detection model is not trained/connected in this prototype; manual inspector verification is required.',
      brightness: null,
      sharpness: null,
      contrast: null,
      resolution: '',
      automatedPrecheckPassed: null,
    };

    try {
      const fileBuffer = fs.readFileSync(req.file.path);
      const formData = new FormData();
      const blob = new Blob([fileBuffer], { type: req.file.mimetype });
      formData.append('file', blob, path.basename(req.file.path));

      const aiRes = await fetch(`${AI_URL()}/api/quality/analyze-image`, {
        method: 'POST',
        body: formData,
      });

      if (aiRes.ok) {
        const data = await aiRes.json();
        aiPrecheck = {
          performed: true,
          mode: data.mode || 'opencv_image_quality_precheck',
          disclaimer: data.disclaimer,
          brightness: data.metrics?.brightness ?? null,
          sharpness: data.metrics?.sharpness ?? null,
          contrast: data.metrics?.contrast ?? null,
          resolution: data.metrics?.resolution || '',
          automatedPrecheckPassed: data.metrics?.imageQualityAdequate ?? null,
        };
      }
    } catch (err) {
      aiPrecheck.disclaimer =
        'FastAPI image pre-check service unreachable; image uploaded for manual inspection.';
    }

    res.json({ imageUrl, aiPrecheck });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/quality (create quality inspection record)
router.post(
  '/',
  protect,
  authorize('admin', 'production_manager'),
  upload.single('image'),
  async (req, res) => {
    try {
      const { productionId, status, defectsFound, notes, imageUrl: existingImageUrl, aiPrecheck } =
        req.body;

      if (!productionId || !status) {
        return res.status(400).json({ message: 'Production batch and inspection status are required' });
      }

      const production = await Production.findById(productionId).populate('product');
      if (!production) return res.status(404).json({ message: 'Production batch not found' });

      const count = await QualityInspection.countDocuments();
      const inspectionCode = `QC-2026-${String(count + 101).padStart(3, '0')}`;

      const finalImageUrl = req.file ? `/uploads/${req.file.filename}` : existingImageUrl || '';
      let parsedPrecheck = aiPrecheck;
      if (typeof aiPrecheck === 'string') {
        try {
          parsedPrecheck = JSON.parse(aiPrecheck);
        } catch {
          parsedPrecheck = undefined;
        }
      }

      const defects = Array.isArray(defectsFound)
        ? defectsFound
        : typeof defectsFound === 'string' && defectsFound.trim()
        ? defectsFound.split(',').map((d) => d.trim())
        : [];

      const inspection = await QualityInspection.create({
        inspectionCode,
        production: production._id,
        product: production.product._id,
        batchNumber: production.batchNumber,
        inspector: req.user._id,
        inspectorName: req.user.name,
        imageUrl: finalImageUrl,
        status,
        defectsFound: defects,
        notes: notes || '',
        aiPrecheck: parsedPrecheck || {
          performed: false,
          mode: 'manual_demo_inspection',
          disclaimer:
            'Manual demo inspection recorded by supervisor. Connect a trained CV defect model for automated defect detection.',
        },
      });

      if (status === 'rejected') {
        await Notification.create({
          title: `QC Rejected: ${production.batchNumber}`,
          message: `Batch ${production.batchNumber} (${production.product.name}) failed quality inspection.`,
          type: 'quality',
          severity: 'warning',
          relatedEntity: { kind: 'QualityInspection', id: inspection._id.toString() },
        });
      }

      const populated = await QualityInspection.findById(inspection._id)
        .populate('product', 'name productCode')
        .populate('production', 'batchNumber qrCodeId manufacturingVillage');

      res.status(201).json(populated);
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }
);

export default router;
