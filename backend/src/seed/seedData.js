import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

import User from '../models/User.js';
import Artisan from '../models/Artisan.js';
import Material from '../models/Material.js';
import Inventory from '../models/Inventory.js';
import Product from '../models/Product.js';
import Customer from '../models/Customer.js';
import Order from '../models/Order.js';
import Production from '../models/Production.js';
import Attendance from '../models/Attendance.js';
import Payment from '../models/Payment.js';
import QualityInspection from '../models/QualityInspection.js';
import Notification from '../models/Notification.js';
import { syncLowStockNotifications } from '../utils/erpHelpers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const ARTISAN_PHOTOS = {
  'ART-101': '/artisans/art-101.jpg',
  'ART-102': '/artisans/art-102.jpg',
  'ART-103': '/artisans/art-103.jpg',
};

const PRODUCT_PHOTOS = {
  'PRD-001': '/products/jute-shopping-bag.jpg',
  'PRD-002': '/products/cotton-tote-bag.jpg',
  'PRD-003': '/products/printed-hand-bag.jpg',
  'PRD-004': '/products/embroidered-bag.jpg',
  'PRD-005': '/products/small-gift-bag.jpg',
  'PRD-006': '/products/woven-sling-bag.jpg',
};

/**
 * Replaces any legacy SVG placeholder image URLs in existing DB records
 * with the photorealistic 3D studio images.
 */
export const upgradeLegacyDemoAssets = async () => {
  for (const [code, url] of Object.entries(PRODUCT_PHOTOS)) {
    await Product.updateMany(
      { productCode: code, imageUrl: { $regex: '^data:image/svg\\+xml' } },
      { $set: { imageUrl: url } }
    );
  }
  for (const [artId, url] of Object.entries(ARTISAN_PHOTOS)) {
    await Artisan.updateMany(
      { artisanId: artId, profilePhoto: { $regex: '^data:image/svg\\+xml' } },
      { $set: { profilePhoto: url } }
    );
  }
  const products = await Product.find({ productCode: { $in: Object.keys(PRODUCT_PHOTOS) } });
  for (const prod of products) {
    await QualityInspection.updateMany(
      { product: prod._id, imageUrl: { $regex: '^data:image/svg\\+xml' } },
      { $set: { imageUrl: PRODUCT_PHOTOS[prod.productCode] } }
    );
  }
};

export const seedDatabase = async ({ force = false } = {}) => {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0 && !force) {
    console.log('Database already seeded. Skipping.');
    return { seeded: false };
  }

  if (force) {
    await Promise.all([
      User.deleteMany({}),
      Artisan.deleteMany({}),
      Material.deleteMany({}),
      Inventory.deleteMany({}),
      Product.deleteMany({}),
      Customer.deleteMany({}),
      Order.deleteMany({}),
      Production.deleteMany({}),
      Attendance.deleteMany({}),
      Payment.deleteMany({}),
      QualityInspection.deleteMany({}),
      Notification.deleteMany({}),
    ]);
  }

  // 1. Artisans (3)
  const artisans = await Artisan.insertMany([
    {
      artisanId: 'ART-101',
      name: 'Meenakshi Devi',
      profilePhoto: ARTISAN_PHOTOS['ART-101'],
      phone: '+91 98421 11201',
      email: 'artisan@gramacraft.in',
      village: 'Chettinad',
      craftGroup: 'Chettinad Eco-Bag Weavers',
      skills: ['Jute Weaving', 'Heavy Stitching', 'Handle Finishing'],
      dailyRate: 480,
      status: 'active',
      isDemo: true,
    },
    {
      artisanId: 'ART-102',
      name: 'Lakshmi Narayanan',
      profilePhoto: ARTISAN_PHOTOS['ART-102'],
      phone: '+91 98421 11202',
      village: 'Kanchipuram',
      craftGroup: 'Kanchi Handloom Guild',
      skills: ['Cotton Tote Stitching', 'Piping', 'Quality Finishing'],
      dailyRate: 520,
      status: 'active',
      isDemo: true,
    },
    {
      artisanId: 'ART-103',
      name: 'Murugan Selvam',
      profilePhoto: ARTISAN_PHOTOS['ART-103'],
      phone: '+91 98421 11203',
      village: 'Erode',
      craftGroup: 'Erode Natural Dye Collective',
      skills: ['Block Printing', 'Natural Dyeing', 'Cotton Cutting'],
      dailyRate: 460,
      status: 'active',
      isDemo: true,
    },
  ]);

  // 2. Users (3: Admin, Production Manager, Artisan)
  const adminUser = await User.create({
    name: 'Kavitha Sundaram',
    email: 'admin@gramacraft.in',
    password: 'Password@123',
    role: 'admin',
    phone: '+91 94430 10001',
    village: 'Chettinad Cluster HQ',
    preferredLanguage: 'en-IN',
    isDemo: true,
  });

  const managerUser = await User.create({
    name: 'Senthil Kumar',
    email: 'manager@gramacraft.in',
    password: 'Password@123',
    role: 'production_manager',
    phone: '+91 94430 10002',
    village: 'Erode Production Hub',
    preferredLanguage: 'ta-IN',
    isDemo: true,
  });

  const artisanUser = await User.create({
    name: 'Meenakshi Devi',
    email: 'artisan@gramacraft.in',
    password: 'Password@123',
    role: 'artisan',
    phone: '+91 98421 11201',
    village: 'Chettinad',
    artisanRef: artisans[0]._id,
    preferredLanguage: 'ta-IN',
    isDemo: true,
  });

  await Artisan.findByIdAndUpdate(artisans[0]._id, { userRef: artisanUser._id });

  // 3. Materials (3)
  const materials = await Material.insertMany([
    {
      materialCode: 'MAT-001',
      name: 'Jute Fabric',
      category: 'fabric',
      unit: 'kg',
      unitCost: 140,
      reorderLevel: 15,
      supplierName: 'Cauvery Natural Fibers Co-op',
      supplierPhone: '+91 94421 33001',
      recyclableOffcut: true,
      wasteReuseIdeas: ['Mini Coin Purses', 'Woven Coasters', 'Plant Pot Sleeves'],
      isDemo: true,
    },
    {
      materialCode: 'MAT-002',
      name: 'Organic Cotton Canvas',
      category: 'fabric',
      unit: 'meters',
      unitCost: 95,
      reorderLevel: 25,
      supplierName: 'Erode Organic Handlooms',
      supplierPhone: '+91 94421 33002',
      recyclableOffcut: true,
      wasteReuseIdeas: ['Small Purses', 'Fabric Keychains', 'Small Gift Bags'],
      isDemo: true,
    },
    {
      materialCode: 'MAT-003',
      name: 'Natural Block-Print Dye',
      category: 'dye',
      unit: 'liters',
      unitCost: 320,
      reorderLevel: 8,
      supplierName: 'Madurai Herbal Colors',
      supplierPhone: '+91 94421 33003',
      recyclableOffcut: false,
      wasteReuseIdeas: ['Tie-Dye Scarf Samples', 'Upcycled Gift Tags'],
      isDemo: true,
    },
  ]);

  // 4. Inventory (3 — Jute Fabric = 10 kg vs 25 kg required for upcoming orders)
  const stockLevels = [10, 48, 6];
  for (let i = 0; i < materials.length; i++) {
    await Inventory.create({
      material: materials[i]._id,
      currentStock: stockLevels[i],
      warehouseLocation: i % 2 === 0 ? 'Chettinad Main Store' : 'Erode Craft Shed',
      lastRestockedAt: new Date(Date.now() - (i + 3) * 86400000),
      purchaseHistory: [
        {
          quantity: stockLevels[i] + 15,
          unitCost: materials[i].unitCost,
          totalCost: (stockLevels[i] + 15) * materials[i].unitCost,
          supplier: materials[i].supplierName,
          purchasedAt: new Date(Date.now() - (i + 10) * 86400000),
          note: 'Cooperative stock purchase',
          recordedBy: adminUser._id,
        },
      ],
      consumptionHistory: [
        {
          quantity: 15,
          productionBatch: 'BATCH-2026-101',
          consumedAt: new Date(Date.now() - 4 * 86400000),
          note: 'Initial batch consumption',
        },
      ],
      isDemo: true,
    });
  }

  // 5. Products (6)
  const products = await Product.insertMany([
    {
      productCode: 'PRD-001',
      name: 'Jute Shopping Bag',
      category: 'Handmade Eco-Friendly Bags',
      unitPrice: 250,
      laborRatePerUnit: 55,
      craftTimeHours: 1.5,
      description: 'Sturdy handwoven natural jute grocery & shopping tote with bamboo handles.',
      imageUrl: PRODUCT_PHOTOS['PRD-001'],
      manufacturingVillage: 'Chettinad',
      materialsRequired: [
        { material: materials[0]._id, materialName: 'Jute Fabric', quantityPerUnit: 0.5, unit: 'kg' },
      ],
      isDemo: true,
    },
    {
      productCode: 'PRD-002',
      name: 'Cotton Tote Bag',
      category: 'Handmade Eco-Friendly Bags',
      unitPrice: 180,
      laborRatePerUnit: 40,
      craftTimeHours: 1.0,
      description: 'Unbleached organic cotton canvas everyday tote sewn by village SHG artisans.',
      imageUrl: PRODUCT_PHOTOS['PRD-002'],
      manufacturingVillage: 'Erode',
      materialsRequired: [
        { material: materials[1]._id, materialName: 'Organic Cotton Canvas', quantityPerUnit: 0.8, unit: 'meters' },
      ],
      isDemo: true,
    },
    {
      productCode: 'PRD-003',
      name: 'Printed Hand Bag',
      category: 'Handmade Eco-Friendly Bags',
      unitPrice: 300,
      laborRatePerUnit: 70,
      craftTimeHours: 2.0,
      description: 'Hand-block printed eco handbag using herbal indigo and madder root dyes.',
      imageUrl: PRODUCT_PHOTOS['PRD-003'],
      manufacturingVillage: 'Madurai',
      materialsRequired: [
        { material: materials[1]._id, materialName: 'Organic Cotton Canvas', quantityPerUnit: 0.9, unit: 'meters' },
        { material: materials[2]._id, materialName: 'Natural Block-Print Dye', quantityPerUnit: 0.2, unit: 'liters' },
      ],
      isDemo: true,
    },
    {
      productCode: 'PRD-004',
      name: 'Embroidered Bag',
      category: 'Handmade Eco-Friendly Bags',
      unitPrice: 450,
      laborRatePerUnit: 120,
      craftTimeHours: 3.0,
      description: 'Traditional hand-embroidered festive tote finished with silk tassels & zari borders.',
      imageUrl: PRODUCT_PHOTOS['PRD-004'],
      manufacturingVillage: 'Kanchipuram',
      materialsRequired: [
        { material: materials[1]._id, materialName: 'Organic Cotton Canvas', quantityPerUnit: 1.0, unit: 'meters' },
        { material: materials[2]._id, materialName: 'Natural Block-Print Dye', quantityPerUnit: 0.15, unit: 'liters' },
      ],
      isDemo: true,
    },
    {
      productCode: 'PRD-005',
      name: 'Small Gift Bag',
      category: 'Handmade Eco-Friendly Bags',
      unitPrice: 120,
      laborRatePerUnit: 30,
      craftTimeHours: 0.6,
      description: 'Compact drawstring eco gift pouch ideal for weddings, events & zero-waste packaging.',
      imageUrl: PRODUCT_PHOTOS['PRD-005'],
      manufacturingVillage: 'Karur',
      materialsRequired: [
        { material: materials[0]._id, materialName: 'Jute Fabric', quantityPerUnit: 0.2, unit: 'kg' },
        { material: materials[1]._id, materialName: 'Organic Cotton Canvas', quantityPerUnit: 0.3, unit: 'meters' },
      ],
      isDemo: true,
    },
    {
      productCode: 'PRD-006',
      name: 'Woven Sling Bag',
      category: 'Handmade Eco-Friendly Bags',
      unitPrice: 280,
      laborRatePerUnit: 65,
      craftTimeHours: 1.8,
      description: 'Lightweight crossbody sling crafted from handwoven jute & organic cotton with a wooden toggle.',
      imageUrl: PRODUCT_PHOTOS['PRD-006'],
      manufacturingVillage: 'Chettinad',
      materialsRequired: [
        { material: materials[0]._id, materialName: 'Jute Fabric', quantityPerUnit: 0.35, unit: 'kg' },
        { material: materials[1]._id, materialName: 'Organic Cotton Canvas', quantityPerUnit: 0.5, unit: 'meters' },
      ],
      isDemo: true,
    },
  ]);

  // 6. Customers (3)
  const customers = await Customer.insertMany([
    {
      name: 'GreenEarth Organic Mart',
      email: 'procurement@greenearth.in',
      phone: '+91 98401 55001',
      company: 'GreenEarth Retail Pvt Ltd',
      address: '42 Luz Church Road, Mylapore',
      city: 'Chennai',
      state: 'Tamil Nadu',
      customerType: 'wholesale',
      isDemo: true,
    },
    {
      name: 'Kovai Eco Collective',
      email: 'orders@kovaieco.org',
      phone: '+91 98401 55002',
      company: 'Kovai Sustainable Trust',
      address: '18 Race Course Road',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      customerType: 'ngo',
      isDemo: true,
    },
    {
      name: 'Nila Heritage Boutique',
      email: 'nila@nilaboutique.in',
      phone: '+91 98401 55003',
      company: 'Nila Crafts',
      address: '71 Indiranagar 100ft Rd',
      city: 'Bengaluru',
      state: 'Karnataka',
      customerType: 'retail',
      isDemo: true,
    },
  ]);

  // 7. Orders (3 — upcoming orders total 50 Jute Shopping Bags = 25 kg Jute Fabric required)
  const now = Date.now();
  const orders = await Order.insertMany([
    {
      orderNumber: 'ORD-2026-101',
      invoiceNumber: 'INV-2026-101',
      customer: customers[0]._id,
      items: [
        { product: products[1]._id, productName: products[1].name, quantity: 60, unitPrice: 180, lineTotal: 10800 },
      ],
      totalAmount: 10800,
      status: 'completed',
      priority: 'normal',
      orderDate: new Date(now - 30 * 86400000),
      dueDate: new Date(now - 15 * 86400000),
      paymentStatus: 'paid',
      notes: 'Delivered to Chennai store',
      createdBy: adminUser._id,
      isDemo: true,
    },
    {
      orderNumber: 'ORD-2026-102',
      invoiceNumber: 'INV-2026-102',
      customer: customers[1]._id,
      items: [
        { product: products[0]._id, productName: products[0].name, quantity: 30, unitPrice: 250, lineTotal: 7500 },
      ],
      totalAmount: 7500,
      status: 'in_production',
      priority: 'urgent',
      orderDate: new Date(now - 3 * 86400000),
      dueDate: new Date(now + 5 * 86400000),
      paymentStatus: 'partial',
      notes: 'Coimbatore eco-fair jute tote batch',
      createdBy: managerUser._id,
      isDemo: true,
    },
    {
      orderNumber: 'ORD-2026-103',
      invoiceNumber: 'INV-2026-103',
      customer: customers[2]._id,
      items: [
        { product: products[0]._id, productName: products[0].name, quantity: 20, unitPrice: 250, lineTotal: 5000 },
        { product: products[2]._id, productName: products[2].name, quantity: 25, unitPrice: 300, lineTotal: 7500 },
      ],
      totalAmount: 12500,
      status: 'pending',
      priority: 'normal',
      orderDate: new Date(now - 1 * 86400000),
      dueDate: new Date(now + 9 * 86400000),
      paymentStatus: 'unpaid',
      notes: 'Monthly boutique restock',
      createdBy: adminUser._id,
      isDemo: true,
    },
  ]);

  // 8. Production Batches (3)
  const batches = await Production.insertMany([
    {
      batchNumber: 'BATCH-2026-101',
      qrCodeId: 'QR-BATCH-2026-101-PRD-002',
      order: orders[0]._id,
      product: products[1]._id,
      assignedArtisans: [artisans[0]._id, artisans[1]._id],
      artisanGroupName: 'Chettinad & Kanchi Guild',
      manufacturingVillage: 'Erode',
      targetQuantity: 60,
      completedQuantity: 60,
      status: 'completed',
      startDate: new Date(now - 28 * 86400000),
      targetDate: new Date(now - 16 * 86400000),
      completedDate: new Date(now - 17 * 86400000),
      materialsConsumed: [
        { material: materials[1]._id, materialName: 'Organic Cotton Canvas', quantity: 48, unit: 'meters' },
      ],
      materialsDeducted: true,
      notes: 'Completed ahead of schedule',
      isDemo: true,
    },
    {
      batchNumber: 'BATCH-2026-102',
      qrCodeId: 'QR-BATCH-2026-102-PRD-003',
      order: orders[2]._id,
      product: products[2]._id,
      assignedArtisans: [artisans[2]._id],
      artisanGroupName: 'Erode Natural Dye Collective',
      manufacturingVillage: 'Madurai',
      targetQuantity: 25,
      completedQuantity: 25,
      status: 'quality_check',
      startDate: new Date(now - 6 * 86400000),
      targetDate: new Date(now + 2 * 86400000),
      materialsConsumed: [
        { material: materials[1]._id, materialName: 'Organic Cotton Canvas', quantity: 22.5, unit: 'meters' },
        { material: materials[2]._id, materialName: 'Natural Block-Print Dye', quantity: 5, unit: 'liters' },
      ],
      materialsDeducted: true,
      notes: 'Ready for final QC signoff',
      isDemo: true,
    },
    {
      batchNumber: 'BATCH-2026-103',
      qrCodeId: 'QR-BATCH-2026-103-PRD-001',
      order: orders[1]._id,
      product: products[0]._id,
      assignedArtisans: [artisans[0]._id],
      artisanGroupName: 'Chettinad Eco-Bag Weavers',
      manufacturingVillage: 'Chettinad',
      targetQuantity: 30,
      completedQuantity: 18,
      status: 'in_progress',
      startDate: new Date(now - 2 * 86400000),
      targetDate: new Date(now + 4 * 86400000),
      materialsConsumed: [
        { material: materials[0]._id, materialName: 'Jute Fabric', quantity: 15, unit: 'kg' },
      ],
      materialsDeducted: true,
      notes: '18 jute bags stitched, 12 remaining',
      isDemo: true,
    },
  ]);

  await Order.findByIdAndUpdate(orders[0]._id, { assignedProductions: [batches[0]._id] });
  await Order.findByIdAndUpdate(orders[1]._id, { assignedProductions: [batches[2]._id] });
  await Order.findByIdAndUpdate(orders[2]._id, { assignedProductions: [batches[1]._id] });

  // 9. Attendance (3 records for today)
  const todayStr = new Date(now).toISOString().slice(0, 10);
  await Attendance.insertMany([
    {
      artisan: artisans[0]._id,
      date: todayStr,
      status: 'present',
      hoursWorked: 8,
      taskNotes: 'Jute bag stitching shift',
      markedBy: managerUser._id,
      isDemo: true,
    },
    {
      artisan: artisans[1]._id,
      date: todayStr,
      status: 'present',
      hoursWorked: 8,
      taskNotes: 'Cotton tote finishing',
      markedBy: managerUser._id,
      isDemo: true,
    },
    {
      artisan: artisans[2]._id,
      date: todayStr,
      status: 'half_day',
      hoursWorked: 4,
      taskNotes: 'Morning block printing',
      markedBy: managerUser._id,
      isDemo: true,
    },
  ]);

  // 10. Payments (3)
  await Payment.insertMany([
    {
      paymentNumber: 'PAY-2026-101',
      artisan: artisans[0]._id,
      periodStart: new Date(now - 28 * 86400000),
      periodEnd: new Date(now - 16 * 86400000),
      completedUnits: 30,
      ratePerUnit: 40,
      bonusAmount: 200,
      amount: 1400,
      workDescription: 'Cotton Tote Bag Batch (BATCH-2026-101 - 30 units)',
      status: 'paid',
      paymentMethod: 'upi',
      paidAt: new Date(now - 14 * 86400000),
      approvedBy: adminUser._id,
      statementNotes: 'Settled via UPI',
      isDemo: true,
    },
    {
      paymentNumber: 'PAY-2026-102',
      artisan: artisans[1]._id,
      periodStart: new Date(now - 28 * 86400000),
      periodEnd: new Date(now - 16 * 86400000),
      completedUnits: 30,
      ratePerUnit: 40,
      bonusAmount: 100,
      amount: 1300,
      workDescription: 'Cotton Tote Bag Batch (BATCH-2026-101 - 30 units)',
      status: 'approved',
      paymentMethod: 'bank_transfer',
      statementNotes: 'Approved for settlement',
      isDemo: true,
    },
    {
      paymentNumber: 'PAY-2026-103',
      artisan: artisans[0]._id,
      periodStart: new Date(now - 5 * 86400000),
      periodEnd: new Date(now),
      completedUnits: 18,
      ratePerUnit: 55,
      bonusAmount: 0,
      amount: 990,
      workDescription: 'Jute Shopping Bag Batch (BATCH-2026-103 partial progress)',
      status: 'pending',
      paymentMethod: 'upi',
      statementNotes: 'Awaiting batch completion & QC',
      isDemo: true,
    },
  ]);

  // 11. Quality Inspections (3)
  await QualityInspection.insertMany([
    {
      inspectionCode: 'QC-2026-101',
      production: batches[0]._id,
      product: products[1]._id,
      batchNumber: batches[0].batchNumber,
      inspector: managerUser._id,
      inspectorName: 'Senthil Kumar',
      imageUrl: products[1].imageUrl,
      status: 'approved',
      defectsFound: [],
      notes: 'Clean seam tension, accurate dimensions (38x42 cm), zero loose threads.',
      inspectedAt: new Date(now - 16 * 86400000),
      aiPrecheck: {
        performed: false,
        mode: 'manual_demo_inspection',
        disclaimer: 'Manual inspection record.',
      },
      isDemo: true,
    },
    {
      inspectionCode: 'QC-2026-102',
      production: batches[1]._id,
      product: products[2]._id,
      batchNumber: batches[1].batchNumber,
      inspector: managerUser._id,
      inspectorName: 'Senthil Kumar',
      imageUrl: products[2].imageUrl,
      status: 'pending',
      defectsFound: [],
      notes: 'Block print dye curing check in progress.',
      inspectedAt: new Date(now - 1 * 86400000),
      aiPrecheck: {
        performed: false,
        mode: 'manual_demo_inspection',
        disclaimer: 'Manual inspection record.',
      },
      isDemo: true,
    },
    {
      inspectionCode: 'QC-2026-103',
      production: batches[2]._id,
      product: products[0]._id,
      batchNumber: batches[2].batchNumber,
      inspector: managerUser._id,
      inspectorName: 'Senthil Kumar',
      imageUrl: products[0].imageUrl,
      status: 'approved',
      defectsFound: [],
      notes: 'Jute weave density and bamboo handle attachment verified.',
      inspectedAt: new Date(now - 1 * 86400000),
      aiPrecheck: {
        performed: false,
        mode: 'manual_demo_inspection',
        disclaimer: 'Manual inspection record.',
      },
      isDemo: true,
    },
  ]);

  // 12. Notifications (3 total: 2 low stock + 1 system notice)
  await syncLowStockNotifications();
  await Notification.create({
    title: 'Sample Workspace Ready',
    message: '3 sample records loaded across each Rural Manufacturing ERP module.',
    type: 'system',
    severity: 'info',
    isDemo: true,
  });

  console.log('Rural Manufacturing ERP demo database seeded (6 products, 3 entries across other modules).');
  return { seeded: true };
};

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  const force = process.argv.includes('--force');
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/rural_erp';
  mongoose
    .connect(uri)
    .then(async () => {
      await seedDatabase({ force });
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}
