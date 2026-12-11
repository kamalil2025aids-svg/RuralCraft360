import express from 'express';
import Order from '../models/Order.js';
import Artisan from '../models/Artisan.js';
import Product from '../models/Product.js';
import Inventory from '../models/Inventory.js';
import Production from '../models/Production.js';
import Payment from '../models/Payment.js';
import Notification from '../models/Notification.js';
import QualityInspection from '../models/QualityInspection.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// GET /api/dashboard
router.get('/', protect, async (req, res) => {
  try {
    const [
      orders,
      artisansCount,
      productsCount,
      inventories,
      productions,
      payments,
      notifications,
      inspections,
    ] = await Promise.all([
      Order.find().populate('customer', 'name city').sort({ createdAt: -1 }),
      Artisan.countDocuments({ status: 'active' }),
      Product.countDocuments({ active: true }),
      Inventory.find().populate('material'),
      Production.find().populate('product', 'name').sort({ updatedAt: -1 }),
      Payment.find(),
      Notification.find({ read: false }).sort({ createdAt: -1 }).limit(10),
      QualityInspection.find().sort({ inspectedAt: -1 }).limit(5),
    ]);

    const totalOrders = orders.length;
    const completedOrders = orders.filter((o) => o.status === 'completed').length;
    const pendingOrders = orders.filter((o) => ['pending', 'in_production', 'quality_check'].includes(o.status)).length;

    const totalRevenue = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    const paidRevenue = orders
      .filter((o) => o.paymentStatus === 'paid' && o.status !== 'cancelled')
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    const lowStockItems = inventories
      .filter((inv) => inv.material && inv.currentStock <= inv.material.reorderLevel)
      .map((inv) => ({
        materialId: inv.material._id,
        name: inv.material.name,
        currentStock: inv.currentStock,
        reorderLevel: inv.material.reorderLevel,
        unit: inv.material.unit,
      }));

    const availableRawMaterials = inventories.length;

    // Production statistics
    const productionStats = {
      planned: productions.filter((p) => p.status === 'planned').length,
      inProgress: productions.filter((p) => p.status === 'in_progress').length,
      qualityCheck: productions.filter((p) => p.status === 'quality_check').length,
      completed: productions.filter((p) => p.status === 'completed').length,
      totalTargetUnits: productions.reduce((s, p) => s + p.targetQuantity, 0),
      totalCompletedUnits: productions.reduce((s, p) => s + p.completedQuantity, 0),
    };

    // Revenue by product (calculated from orders)
    const productRevenueMap = new Map();
    for (const o of orders) {
      if (o.status === 'cancelled') continue;
      for (const item of o.items) {
        const cur = productRevenueMap.get(item.productName) || { name: item.productName, revenue: 0, units: 0 };
        cur.revenue += item.lineTotal;
        cur.units += item.quantity;
        productRevenueMap.set(item.productName, cur);
      }
    }

    // Monthly revenue trend from orders
    const monthlyMap = new Map();
    for (const o of orders) {
      if (o.status === 'cancelled') continue;
      const d = new Date(o.orderDate || o.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-IN', { month: 'short', year: '2-digit' });
      const cur = monthlyMap.get(key) || { month: label, key, revenue: 0, orders: 0 };
      cur.revenue += o.totalAmount;
      cur.orders += 1;
      monthlyMap.set(key, cur);
    }
    const revenueTrend = Array.from(monthlyMap.values()).sort((a, b) => a.key.localeCompare(b.key));

    // Pending artisan payments
    const pendingPaymentsAmount = payments
      .filter((p) => p.status !== 'paid')
      .reduce((sum, p) => sum + p.amount, 0);

    // Recent activities built dynamically from recent orders, productions & quality checks
    const recentActivities = [
      ...orders.slice(0, 4).map((o) => ({
        id: `ord-${o._id}`,
        type: 'order',
        title: `Order ${o.orderNumber} (${o.status.replace('_', ' ')})`,
        detail: `${o.customer?.name || 'Customer'} • ₹${o.totalAmount.toLocaleString('en-IN')}`,
        timestamp: o.updatedAt,
      })),
      ...productions.slice(0, 4).map((p) => ({
        id: `prod-${p._id}`,
        type: 'production',
        title: `Batch ${p.batchNumber}: ${p.product?.name || 'Bag'}`,
        detail: `${p.completedQuantity}/${p.targetQuantity} units • ${p.status.replace('_', ' ')}`,
        timestamp: p.updatedAt,
      })),
      ...inspections.slice(0, 3).map((qc) => ({
        id: `qc-${qc._id}`,
        type: 'quality',
        title: `QC ${qc.inspectionCode}: ${qc.status.toUpperCase()}`,
        detail: `Batch ${qc.batchNumber} inspected by ${qc.inspectorName}`,
        timestamp: qc.inspectedAt,
      })),
    ]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 8);

    res.json({
      isDemoData: true,
      kpis: {
        totalOrders,
        completedOrders,
        pendingOrders,
        totalArtisans: artisansCount,
        totalProducts: productsCount,
        availableRawMaterials,
        lowStockCount: lowStockItems.length,
        totalRevenue,
        paidRevenue,
        pendingPaymentsAmount,
      },
      productionStats,
      revenueTrend,
      productBreakdown: Array.from(productRevenueMap.values()),
      lowStockItems,
      notifications,
      recentActivities,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
