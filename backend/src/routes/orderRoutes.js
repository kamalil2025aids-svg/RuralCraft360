import express from 'express';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Customer from '../models/Customer.js';
import Production from '../models/Production.js';
import Notification from '../models/Notification.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// GET /api/orders
router.get('/', protect, async (req, res) => {
  try {
    const { status, search } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.status = status;

    let orders = await Order.find(filter)
      .populate('customer')
      .populate('items.product', 'name productCode unitPrice manufacturingVillage')
      .populate('assignedProductions', 'batchNumber status completedQuantity targetQuantity qrCodeId')
      .sort({ createdAt: -1 });

    if (search) {
      const q = search.toLowerCase();
      orders = orders.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(q) ||
          o.customer?.name?.toLowerCase().includes(q) ||
          o.items.some((i) => i.productName.toLowerCase().includes(q))
      );
    }

    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/orders/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('customer')
      .populate('items.product')
      .populate('assignedProductions');
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/orders
router.post('/', protect, authorize('admin', 'production_manager'), async (req, res) => {
  try {
    const { customerId, items, dueDate, priority, notes, paymentStatus } = req.body;
    if (!customerId || !items || !items.length || !dueDate) {
      return res.status(400).json({ message: 'Customer, items, and due date are required' });
    }

    const customer = await Customer.findById(customerId);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    const enrichedItems = [];
    let totalAmount = 0;

    for (const item of items) {
      const product = await Product.findById(item.productId || item.product);
      if (!product) return res.status(404).json({ message: 'One of the selected products was not found' });
      const qty = Number(item.quantity);
      if (!qty || qty < 1) return res.status(400).json({ message: 'Quantity must be at least 1' });
      const lineTotal = product.unitPrice * qty;
      totalAmount += lineTotal;
      enrichedItems.push({
        product: product._id,
        productName: product.name,
        quantity: qty,
        unitPrice: product.unitPrice,
        lineTotal,
      });
    }

    const count = await Order.countDocuments();
    const orderNumber = `ORD-2026-${String(count + 101).padStart(3, '0')}`;
    const invoiceNumber = `INV-2026-${String(count + 101).padStart(3, '0')}`;

    const order = await Order.create({
      orderNumber,
      invoiceNumber,
      customer: customer._id,
      items: enrichedItems,
      totalAmount,
      dueDate: new Date(dueDate),
      priority: priority || 'normal',
      paymentStatus: paymentStatus || 'unpaid',
      notes: notes || '',
      createdBy: req.user._id,
    });

    await Notification.create({
      title: `New Order Created: ${orderNumber}`,
      message: `Order for ${customer.name} totaling ₹${totalAmount.toLocaleString('en-IN')} created.`,
      type: 'order',
      severity: 'info',
      relatedEntity: { kind: 'Order', id: order._id.toString() },
    });

    const populated = await Order.findById(order._id).populate('customer').populate('items.product');
    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/orders/:id
router.put('/:id', protect, authorize('admin', 'production_manager'), async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const { status, priority, dueDate, notes, paymentStatus, items, customerId } = req.body;

    if (customerId) order.customer = customerId;
    if (status) order.status = status;
    if (priority) order.priority = priority;
    if (dueDate) order.dueDate = new Date(dueDate);
    if (notes !== undefined) order.notes = notes;
    if (paymentStatus) order.paymentStatus = paymentStatus;

    if (items && items.length > 0) {
      const enrichedItems = [];
      let totalAmount = 0;
      for (const item of items) {
        const product = await Product.findById(item.productId || item.product);
        if (!product) return res.status(404).json({ message: 'Product not found' });
        const qty = Number(item.quantity);
        const lineTotal = product.unitPrice * qty;
        totalAmount += lineTotal;
        enrichedItems.push({
          product: product._id,
          productName: product.name,
          quantity: qty,
          unitPrice: product.unitPrice,
          lineTotal,
        });
      }
      order.items = enrichedItems;
      order.totalAmount = totalAmount;
    }

    await order.save();
    const populated = await Order.findById(order._id)
      .populate('customer')
      .populate('items.product')
      .populate('assignedProductions');
    res.json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/orders/:id/assign-production
router.post('/:id/assign-production', protect, authorize('admin', 'production_manager'), async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('items.product');
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const { assignedArtisans = [], targetDate, artisanGroupName, notes } = req.body;
    const createdBatches = [];
    const baseCount = await Production.countDocuments();

    for (let idx = 0; idx < order.items.length; idx++) {
      const item = order.items[idx];
      const product = item.product;
      const seq = baseCount + idx + 101;
      const batchNumber = `BATCH-2026-${String(seq).padStart(3, '0')}`;
      const qrCodeId = `QR-${batchNumber}-${product.productCode}`;

      const prod = await Production.create({
        batchNumber,
        qrCodeId,
        order: order._id,
        product: product._id,
        assignedArtisans,
        artisanGroupName: artisanGroupName || `${product.manufacturingVillage} Guild`,
        manufacturingVillage: product.manufacturingVillage || 'Chettinad Cluster',
        targetQuantity: item.quantity,
        completedQuantity: 0,
        status: 'planned',
        targetDate: targetDate ? new Date(targetDate) : order.dueDate,
        notes: notes || `Production batch for ${order.orderNumber}`,
      });

      order.assignedProductions.push(prod._id);
      createdBatches.push(prod);
    }

    if (order.status === 'pending') {
      order.status = 'in_production';
    }
    await order.save();

    res.status(201).json({
      message: `${createdBatches.length} production batch(es) created for ${order.orderNumber}`,
      batches: createdBatches,
      order,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/orders/:id
router.delete('/:id', protect, authorize('admin', 'production_manager'), async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    await order.deleteOne();
    res.json({ message: `Order ${order.orderNumber} deleted` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
