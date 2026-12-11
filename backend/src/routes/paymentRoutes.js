import express from 'express';
import Payment from '../models/Payment.js';
import Artisan from '../models/Artisan.js';
import Production from '../models/Production.js';
import Notification from '../models/Notification.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// GET /api/payments
router.get('/', protect, async (req, res) => {
  try {
    const filter = {};
    if (req.user.role === 'artisan' && req.user.artisanRef) {
      filter.artisan = req.user.artisanRef;
    }

    const payments = await Payment.find(filter)
      .populate('artisan', 'artisanId name village phone craftGroup')
      .sort({ createdAt: -1 });

    const summary = {
      totalPaid: payments.filter((p) => p.status === 'paid').reduce((s, p) => s + p.amount, 0),
      totalPending: payments.filter((p) => p.status !== 'paid').reduce((s, p) => s + p.amount, 0),
      count: payments.length,
    };

    res.json({ payments, summary });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/payments/calculate (calculate earnings from completed batches for an artisan)
router.post('/calculate', protect, authorize('admin', 'production_manager'), async (req, res) => {
  try {
    const { artisanId } = req.body;
    const artisan = await Artisan.findById(artisanId);
    if (!artisan) return res.status(404).json({ message: 'Artisan not found' });

    const batches = await Production.find({
      assignedArtisans: artisanId,
      status: 'completed',
    }).populate('product', 'name laborRatePerUnit');

    let totalUnits = 0;
    let totalEarnedFromWork = 0;
    const breakdown = [];

    for (const b of batches) {
      const shareCount = Math.max(1, b.assignedArtisans.length);
      const units = Math.round(b.completedQuantity / shareCount);
      const rate = b.product?.laborRatePerUnit || 45;
      const earned = units * rate;
      totalUnits += units;
      totalEarnedFromWork += earned;
      breakdown.push({
        batchNumber: b.batchNumber,
        productName: b.product?.name || 'Handmade Bag',
        units,
        ratePerUnit: rate,
        earned,
      });
    }

    res.json({
      artisan: { _id: artisan._id, artisanId: artisan.artisanId, name: artisan.name },
      totalUnits,
      averageRatePerUnit: totalUnits > 0 ? Math.round(totalEarnedFromWork / totalUnits) : 45,
      estimatedTotalAmount: totalEarnedFromWork,
      breakdown,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/payments
router.post('/', protect, authorize('admin', 'production_manager'), async (req, res) => {
  try {
    const {
      artisanId,
      periodStart,
      periodEnd,
      completedUnits,
      ratePerUnit,
      bonusAmount = 0,
      workDescription,
      paymentMethod,
      statementNotes,
    } = req.body;

    if (!artisanId || completedUnits === undefined || ratePerUnit === undefined) {
      return res.status(400).json({ message: 'Artisan, completed units, and rate per unit are required' });
    }

    const artisan = await Artisan.findById(artisanId);
    if (!artisan) return res.status(404).json({ message: 'Artisan not found' });

    const units = Number(completedUnits);
    const rate = Number(ratePerUnit);
    const bonus = Number(bonusAmount) || 0;
    const amount = Number((units * rate + bonus).toFixed(2));

    const count = await Payment.countDocuments();
    const paymentNumber = `PAY-2026-${String(count + 101).padStart(3, '0')}`;

    const payment = await Payment.create({
      paymentNumber,
      artisan: artisan._id,
      periodStart: periodStart ? new Date(periodStart) : new Date(Date.now() - 14 * 86400000),
      periodEnd: periodEnd ? new Date(periodEnd) : new Date(),
      completedUnits: units,
      ratePerUnit: rate,
      bonusAmount: bonus,
      amount,
      workDescription: workDescription || 'Handcrafted Eco-Bag Batch Production',
      status: 'pending',
      paymentMethod: paymentMethod || 'upi',
      statementNotes: statementNotes || '',
    });

    const populated = await Payment.findById(payment._id).populate('artisan', 'artisanId name village phone');
    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PATCH /api/payments/:id/status
router.patch('/:id/status', protect, authorize('admin'), async (req, res) => {
  try {
    const { status, paymentMethod } = req.body;
    const payment = await Payment.findById(req.params.id).populate('artisan', 'name artisanId');
    if (!payment) return res.status(404).json({ message: 'Payment not found' });

    if (status) payment.status = status;
    if (paymentMethod) payment.paymentMethod = paymentMethod;
    if (status === 'paid') {
      payment.paidAt = new Date();
      payment.approvedBy = req.user._id;
      await Notification.create({
        title: `Artisan Payment Settled: ${payment.paymentNumber}`,
        message: `₹${payment.amount.toLocaleString('en-IN')} paid to ${payment.artisan?.name || 'Artisan'}.`,
        type: 'payment',
        severity: 'info',
        relatedEntity: { kind: 'Payment', id: payment._id.toString() },
      });
    }

    await payment.save();
    res.json(payment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
