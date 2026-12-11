import express from 'express';
import Customer from '../models/Customer.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// GET /api/customers
router.get('/', protect, async (req, res) => {
  try {
    const customers = await Customer.find().sort({ name: 1 });
    res.json(customers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/customers
router.post('/', protect, authorize('admin', 'production_manager'), async (req, res) => {
  try {
    const { name, phone, email, company, address, city, state, customerType } = req.body;
    if (!name || !phone) {
      return res.status(400).json({ message: 'Customer name and phone are required' });
    }
    const customer = await Customer.create({
      name,
      phone,
      email,
      company,
      address,
      city,
      state,
      customerType,
    });
    res.status(201).json(customer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
