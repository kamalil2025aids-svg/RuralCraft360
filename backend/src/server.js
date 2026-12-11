import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import connectDB from './config/db.js';
import { seedDatabase, upgradeLegacyDemoAssets } from './seed/seedData.js';
import { protect, authorize } from './middleware/auth.js';

import authRoutes from './routes/authRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import productRoutes from './routes/productRoutes.js';
import customerRoutes from './routes/customerRoutes.js';
import inventoryRoutes from './routes/inventoryRoutes.js';
import materialRoutes from './routes/materialRoutes.js';
import productionRoutes from './routes/productionRoutes.js';
import artisanRoutes from './routes/artisanRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import qualityRoutes from './routes/qualityRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import voiceRoutes from './routes/voiceRoutes.js';
import qrRoutes from './routes/qrRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static uploaded quality inspection images
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

// Health check
app.get('/api/health', async (req, res) => {
  let aiStatus = 'offline';
  try {
    const aiRes = await fetch(`${process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000'}/health`);
    if (aiRes.ok) aiStatus = 'online';
  } catch {
    aiStatus = 'offline';
  }
  res.json({
    status: 'ok',
    service: 'Rural Manufacturing ERP Backend',
    database: 'mongodb',
    aiService: aiStatus,
    timestamp: new Date().toISOString(),
  });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/products', productRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/materials', materialRoutes);
app.use('/api/production', productionRoutes);
app.use('/api/artisans', artisanRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/quality', qualityRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/voice', voiceRoutes);
app.use('/api/qr', qrRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/notifications', notificationRoutes);

// Admin-only demo data reset endpoint
app.post('/api/seed/reset', protect, authorize('admin'), async (req, res) => {
  try {
    await seedDatabase({ force: true });
    res.json({ message: 'Demo dataset reset successfully.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Internal Server Error' });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  await seedDatabase({ force: false });
  await upgradeLegacyDemoAssets();
  app.listen(PORT, () => {
    console.log(`Express ERP backend running on http://127.0.0.1:${PORT}`);
  });
};

startServer();
