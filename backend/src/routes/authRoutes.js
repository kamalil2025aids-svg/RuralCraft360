import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Artisan from '../models/Artisan.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

const generateToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET || 'rural_erp_dev_secret_key_2026_grama_craft',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, phone, village, preferredLanguage } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const allowedRoles = ['admin', 'production_manager', 'artisan'];
    const assignedRole = allowedRoles.includes(role) ? role : 'artisan';

    let artisanRef = null;
    if (assignedRole === 'artisan') {
      const count = await Artisan.countDocuments();
      const artisan = await Artisan.create({
        artisanId: `ART-${101 + count}`,
        name,
        phone: phone || '9876500000',
        email: email.toLowerCase(),
        village: village || 'Chettinad Cluster',
        skills: ['Bag Stitching'],
      });
      artisanRef = artisan._id;
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: assignedRole,
      phone: phone || '',
      village: village || 'Chettinad Cluster',
      artisanRef,
      preferredLanguage: preferredLanguage || 'en-IN',
    });

    if (artisanRef) {
      await Artisan.findByIdAndUpdate(artisanRef, { userRef: user._id });
    }

    res.status(201).json({
      token: generateToken(user._id),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        village: user.village,
        artisanRef: user.artisanRef,
        preferredLanguage: user.preferredLanguage,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (!user.active) {
      return res.status(403).json({ message: 'Account is deactivated' });
    }

    res.json({
      token: generateToken(user._id),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        village: user.village,
        artisanRef: user.artisanRef,
        preferredLanguage: user.preferredLanguage,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json({ user: req.user });
});

// PATCH /api/auth/preferences
router.patch('/preferences', protect, async (req, res) => {
  try {
    const { preferredLanguage, name, phone, village } = req.body;
    const updates = {};
    if (preferredLanguage && ['en-IN', 'ta-IN'].includes(preferredLanguage)) {
      updates.preferredLanguage = preferredLanguage;
    }
    if (name) updates.name = name;
    if (phone !== undefined) updates.phone = phone;
    if (village !== undefined) updates.village = village;

    const updated = await User.findByIdAndUpdate(req.user._id, updates, { new: true }).select('-password');
    res.json({ user: updated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
