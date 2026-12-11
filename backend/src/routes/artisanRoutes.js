import express from 'express';
import Artisan from '../models/Artisan.js';
import Production from '../models/Production.js';
import Attendance from '../models/Attendance.js';
import Payment from '../models/Payment.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// GET /api/artisans
router.get('/', protect, async (req, res) => {
  try {
    const artisans = await Artisan.find().sort({ artisanId: 1 });
    const [productions, attendances, payments] = await Promise.all([
      Production.find().populate('product', 'name laborRatePerUnit'),
      Attendance.find(),
      Payment.find(),
    ]);

    const enriched = artisans.map((art) => {
      const idStr = art._id.toString();
      const myBatches = productions.filter((p) =>
        p.assignedArtisans.some((a) => a.toString() === idStr)
      );
      const completedUnits = myBatches.reduce((sum, b) => {
        const share = b.assignedArtisans.length > 0 ? b.completedQuantity / b.assignedArtisans.length : 0;
        return sum + Math.round(share);
      }, 0);

      const myAttendance = attendances.filter((a) => a.artisan.toString() === idStr);
      const presentDays = myAttendance.filter((a) => a.status === 'present').length;
      const halfDays = myAttendance.filter((a) => a.status === 'half_day').length;

      const myPayments = payments.filter((p) => p.artisan.toString() === idStr);
      const totalPaid = myPayments
        .filter((p) => p.status === 'paid')
        .reduce((s, p) => s + p.amount, 0);
      const pendingEarnings = myPayments
        .filter((p) => p.status !== 'paid')
        .reduce((s, p) => s + p.amount, 0);

      return {
        ...art.toObject(),
        assignedTasksCount: myBatches.filter((b) => b.status !== 'completed').length,
        completedBatchesCount: myBatches.filter((b) => b.status === 'completed').length,
        completedUnits,
        attendanceSummary: {
          totalRecords: myAttendance.length,
          presentDays,
          halfDays,
        },
        earningsSummary: {
          totalPaid,
          pendingEarnings,
          totalEarnings: totalPaid + pendingEarnings,
          paymentHistory: myPayments,
        },
        assignedTasks: myBatches.map((b) => ({
          _id: b._id,
          batchNumber: b.batchNumber,
          productName: b.product?.name || 'Handmade Bag',
          targetQuantity: b.targetQuantity,
          completedQuantity: b.completedQuantity,
          status: b.status,
        })),
      };
    });

    res.json(enriched);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/artisans
router.post('/', protect, authorize('admin', 'production_manager'), async (req, res) => {
  try {
    const { name, phone, email, village, craftGroup, skills, dailyRate, profilePhoto } = req.body;
    if (!name || !phone || !village) {
      return res.status(400).json({ message: 'Name, phone, and village are required' });
    }
    const count = await Artisan.countDocuments();
    const artisanId = `ART-${101 + count}`;

    const artisan = await Artisan.create({
      artisanId,
      name,
      phone,
      email: email || '',
      village,
      craftGroup: craftGroup || `${village} Artisans`,
      skills: Array.isArray(skills)
        ? skills
        : typeof skills === 'string'
        ? skills.split(',').map((s) => s.trim()).filter(Boolean)
        : ['Handloom Stitching'],
      dailyRate: Number(dailyRate) || 450,
      profilePhoto: profilePhoto || '',
    });

    res.status(201).json(artisan);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/artisans/:id
router.put('/:id', protect, authorize('admin', 'production_manager'), async (req, res) => {
  try {
    const artisan = await Artisan.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!artisan) return res.status(404).json({ message: 'Artisan not found' });
    res.json(artisan);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
