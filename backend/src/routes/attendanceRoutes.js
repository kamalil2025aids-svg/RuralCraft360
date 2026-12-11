import express from 'express';
import Attendance from '../models/Attendance.js';
import Artisan from '../models/Artisan.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// GET /api/attendance?date=YYYY-MM-DD&month=YYYY-MM
router.get('/', protect, async (req, res) => {
  try {
    const { date, month } = req.query;
    const filter = {};
    if (date) filter.date = date;
    else if (month) filter.date = { $regex: `^${month}` };

    const records = await Attendance.find(filter)
      .populate('artisan', 'artisanId name village craftGroup')
      .sort({ date: -1, createdAt: -1 });

    // Build monthly summary per artisan if month provided or across all loaded records
    const summaryMap = new Map();
    for (const rec of records) {
      if (!rec.artisan) continue;
      const id = rec.artisan._id.toString();
      const entry = summaryMap.get(id) || {
        artisanId: rec.artisan.artisanId,
        name: rec.artisan.name,
        village: rec.artisan.village,
        present: 0,
        absent: 0,
        halfDay: 0,
        totalHours: 0,
      };
      if (rec.status === 'present') entry.present += 1;
      else if (rec.status === 'absent') entry.absent += 1;
      else if (rec.status === 'half_day') entry.halfDay += 1;
      entry.totalHours += rec.hoursWorked || 0;
      summaryMap.set(id, entry);
    }

    res.json({
      records,
      monthlyReport: Array.from(summaryMap.values()),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/attendance (upsert daily attendance)
router.post('/', protect, authorize('admin', 'production_manager'), async (req, res) => {
  try {
    const { artisanId, date, status, hoursWorked, taskNotes } = req.body;
    if (!artisanId || !date || !status) {
      return res.status(400).json({ message: 'Artisan, date, and status are required' });
    }

    const artisan = await Artisan.findById(artisanId);
    if (!artisan) return res.status(404).json({ message: 'Artisan not found' });

    const hours =
      hoursWorked !== undefined
        ? Number(hoursWorked)
        : status === 'present'
        ? 8
        : status === 'half_day'
        ? 4
        : 0;

    const record = await Attendance.findOneAndUpdate(
      { artisan: artisanId, date },
      {
        artisan: artisanId,
        date,
        status,
        hoursWorked: hours,
        taskNotes: taskNotes || '',
        markedBy: req.user._id,
      },
      { upsert: true, new: true, runValidators: true }
    ).populate('artisan', 'artisanId name village');

    res.status(201).json(record);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
