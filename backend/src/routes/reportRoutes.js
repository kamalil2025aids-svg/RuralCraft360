import express from 'express';
import Order from '../models/Order.js';
import Production from '../models/Production.js';
import Attendance from '../models/Attendance.js';
import Payment from '../models/Payment.js';
import QualityInspection from '../models/QualityInspection.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// GET /api/reports/summary
router.get('/summary', protect, async (req, res) => {
  try {
    const [orders, productions, attendances, payments, inspections] = await Promise.all([
      Order.find().populate('customer', 'name city'),
      Production.find().populate('product', 'name'),
      Attendance.find().populate('artisan', 'artisanId name village'),
      Payment.find().populate('artisan', 'artisanId name village'),
      QualityInspection.find().populate('product', 'name'),
    ]);

    const orderSummary = {
      total: orders.length,
      completed: orders.filter((o) => o.status === 'completed').length,
      totalRevenue: orders
        .filter((o) => o.status !== 'cancelled')
        .reduce((s, o) => s + o.totalAmount, 0),
    };

    const productionSummary = {
      totalBatches: productions.length,
      completedBatches: productions.filter((p) => p.status === 'completed').length,
      totalTargetUnits: productions.reduce((s, p) => s + p.targetQuantity, 0),
      totalCompletedUnits: productions.reduce((s, p) => s + p.completedQuantity, 0),
    };

    const paymentSummary = {
      totalDisbursed: payments
        .filter((p) => p.status === 'paid')
        .reduce((s, p) => s + p.amount, 0),
      totalPending: payments
        .filter((p) => p.status !== 'paid')
        .reduce((s, p) => s + p.amount, 0),
    };

    const qualitySummary = {
      totalInspections: inspections.length,
      approved: inspections.filter((q) => q.status === 'approved').length,
      rejected: inspections.filter((q) => q.status === 'rejected').length,
    };

    const attendanceSummary = {
      totalRecords: attendances.length,
      present: attendances.filter((a) => a.status === 'present').length,
      halfDay: attendances.filter((a) => a.status === 'half_day').length,
      absent: attendances.filter((a) => a.status === 'absent').length,
      totalHours: attendances.reduce((s, a) => s + (a.hoursWorked || 0), 0),
    };

    res.json({
      generatedAt: new Date().toISOString(),
      orderSummary,
      productionSummary,
      paymentSummary,
      qualitySummary,
      attendanceSummary,
      orders,
      productions,
      payments,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
