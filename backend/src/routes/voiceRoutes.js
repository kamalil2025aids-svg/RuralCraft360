import express from 'express';
import Order from '../models/Order.js';
import Inventory from '../models/Inventory.js';
import Attendance from '../models/Attendance.js';
import Payment from '../models/Payment.js';
import Production from '../models/Production.js';
import Product from '../models/Product.js';
import Customer from '../models/Customer.js';
import Artisan from '../models/Artisan.js';
import Notification from '../models/Notification.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
const AI_URL = () => process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';

const MATERIAL_NAME_TA = {
  'Jute Fabric': 'சணல் துணி',
  'Organic Cotton Canvas': 'இயற்கை பருத்தி துணி',
  'Natural Block-Print Dye': 'இயற்கை அச்சுச் சாயம்',
};

const UNIT_TA = {
  kg: 'கிலோ',
  meters: 'மீட்டர்',
  liters: 'லிட்டர்',
  pieces: 'எண்ணிக்கை',
};

const PRODUCT_NAME_TA = {
  'Jute Shopping Bag': 'சணல் ஷாப்பிங் பை',
  'Cotton Tote Bag': 'பருத்தி டோட் பை',
  'Printed Hand Bag': 'அச்சிடப்பட்ட கைப்பை',
  'Embroidered Bag': 'எம்பிராய்டரி பை',
  'Small Gift Bag': 'சிறிய பரிசுப் பை',
  'Woven Sling Bag': 'நெய்த ஸ்லிங் பை',
};

const taMaterial = (name) => MATERIAL_NAME_TA[name] || name;
const taUnit = (unit) => UNIT_TA[unit] || unit;
const taProduct = (name) => PRODUCT_NAME_TA[name] || name;

// Local deterministic fallback parser in case FastAPI is restarting, still delegates to FastAPI first
async function parseUtterance(text, language) {
  const res = await fetch(`${AI_URL()}/api/voice/parse`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, language }),
  });
  if (!res.ok) {
    throw new Error(`Voice NLU service returned ${res.status}`);
  }
  return res.json();
}

// POST /api/voice/command
router.post('/command', protect, async (req, res) => {
  try {
    const { text, language = 'ta-IN' } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Voice or text command cannot be empty' });
    }

    let parsed;
    try {
      parsed = await parseUtterance(text, language);
    } catch (err) {
      return res.status(503).json({
        success: false,
        message: 'Voice NLU AI service is unreachable. Please ensure FastAPI is running.',
        detail: err.message,
      });
    }

    const { intent, entities = {}, replyLanguage } = parsed;
    const isTamil = (replyLanguage || language) === 'ta-IN';

    // Role checks for restricted domains
    const role = req.user.role;

    if (intent === 'check_orders') {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const [allOrders, todayOrders, pendingCount, completedCount] = await Promise.all([
        Order.countDocuments(),
        Order.countDocuments({ createdAt: { $gte: todayStart } }),
        Order.countDocuments({ status: { $in: ['pending', 'in_production', 'quality_check'] } }),
        Order.countDocuments({ status: 'completed' }),
      ]);

      const recent = await Order.find().populate('customer', 'name').sort({ createdAt: -1 }).limit(3);

      const spokenText = isTamil
        ? `மொத்தம் ${allOrders} ஆர்டர்கள் உள்ளன. இன்று ${todayOrders} புதிய ஆர்டர்கள், ${pendingCount} நிலுவையில் மற்றும் ${completedCount} முடிந்துள்ளன.`
        : `There are ${allOrders} total orders: ${todayOrders} created today, ${pendingCount} pending or in production, and ${completedCount} completed.`;

      return res.json({
        success: true,
        intent,
        requiresConfirmation: false,
        spokenText,
        replyLanguage: isTamil ? 'ta-IN' : 'en-IN',
        data: { allOrders, todayOrders, pendingCount, completedCount, recent },
        navigateTo: '/orders',
      });
    }

    if (intent === 'check_stock') {
      const inventories = await Inventory.find().populate('material');
      const queryTerm = (entities.itemQuery || '').toLowerCase();

      let matched = inventories.filter((i) => i.material);
      if (queryTerm) {
        const filtered = matched.filter((i) =>
          i.material.name.toLowerCase().includes(queryTerm)
        );
        if (filtered.length > 0) matched = filtered;
      }

      const lowItems = matched.filter((i) => i.currentStock <= i.material.reorderLevel);
      const summaryLinesEn = matched
        .slice(0, 4)
        .map((i) => `${i.material.name}: ${i.currentStock} ${i.material.unit}`);
      const summaryLinesTa = matched
        .slice(0, 4)
        .map((i) => `${taMaterial(i.material.name)}: ${i.currentStock} ${taUnit(i.material.unit)}`);

      let spokenText;
      if (matched.length === 1) {
        const item = matched[0];
        spokenText = isTamil
          ? `${taMaterial(item.material.name)} கையிருப்பு ${item.currentStock} ${taUnit(item.material.unit)} உள்ளது. குறைந்தபட்ச அளவு ${item.material.reorderLevel} ${taUnit(item.material.unit)}.`
          : `${item.material.name} stock is ${item.currentStock} ${item.material.unit} (reorder level ${item.material.reorderLevel} ${item.material.unit}).`;
      } else {
        spokenText = isTamil
          ? `தற்போதைய கையிருப்பு: ${summaryLinesTa.join(', ')}. ${lowItems.length} பொருட்கள் குறைவாக உள்ளன.`
          : `Current stock summary: ${summaryLinesEn.join(', ')}. ${lowItems.length} material(s) are low on stock.`;
      }

      return res.json({
        success: true,
        intent,
        requiresConfirmation: false,
        spokenText,
        replyLanguage: isTamil ? 'ta-IN' : 'en-IN',
        data: {
          items: matched.map((i) => ({
            name: i.material.name,
            currentStock: i.currentStock,
            unit: i.material.unit,
            reorderLevel: i.material.reorderLevel,
            isLow: i.currentStock <= i.material.reorderLevel,
          })),
        },
        navigateTo: '/inventory',
      });
    }

    if (intent === 'check_attendance') {
      const todayStr = new Date().toISOString().slice(0, 10);
      const [todayRecords, totalArtisans] = await Promise.all([
        Attendance.find({ date: todayStr }).populate('artisan', 'name artisanId'),
        Artisan.countDocuments({ status: 'active' }),
      ]);

      const present = todayRecords.filter((r) => r.status === 'present').length;
      const halfDay = todayRecords.filter((r) => r.status === 'half_day').length;
      const absent = todayRecords.filter((r) => r.status === 'absent').length;

      const spokenText = isTamil
        ? `இன்று (${todayStr}) மொத்த ${totalArtisans} கைவினைஞர்களில் ${present} பேர் வருகை, ${halfDay} அரை நாள், ${absent} பேர் விடுப்பு.`
        : `Today (${todayStr}), out of ${totalArtisans} active artisans: ${present} present, ${halfDay} half-day, and ${absent} absent.`;

      return res.json({
        success: true,
        intent,
        requiresConfirmation: false,
        spokenText,
        replyLanguage: isTamil ? 'ta-IN' : 'en-IN',
        data: { date: todayStr, totalArtisans, present, halfDay, absent, records: todayRecords },
        navigateTo: '/attendance',
      });
    }

    if (intent === 'check_payments') {
      const filter = role === 'artisan' && req.user.artisanRef ? { artisan: req.user.artisanRef } : {};
      const payments = await Payment.find(filter).populate('artisan', 'name artisanId');
      const pending = payments.filter((p) => p.status !== 'paid');
      const pendingTotal = pending.reduce((s, p) => s + p.amount, 0);

      const spokenText = isTamil
        ? `நிலுவையில் உள்ள ஊதியம் ${pending.length} பதிவுகளில் மொத்தம் ₹${pendingTotal.toLocaleString('en-IN')} ஆகும்.`
        : `There are ${pending.length} pending payment(s) totaling ₹${pendingTotal.toLocaleString('en-IN')}.`;

      return res.json({
        success: true,
        intent,
        requiresConfirmation: false,
        spokenText,
        replyLanguage: isTamil ? 'ta-IN' : 'en-IN',
        data: { pendingCount: pending.length, pendingTotal, pending },
        navigateTo: '/payments',
      });
    }

    if (intent === 'check_production') {
      const batches = await Production.find().populate('product', 'name');
      const planned = batches.filter((b) => b.status === 'planned').length;
      const inProgress = batches.filter((b) => b.status === 'in_progress').length;
      const qualityCheck = batches.filter((b) => b.status === 'quality_check').length;
      const completed = batches.filter((b) => b.status === 'completed').length;

      const spokenText = isTamil
        ? `உற்பத்தி நிலை: ${inProgress} தொகுதிகள் பணியில் உள்ளன, ${planned} திட்டமிடப்பட்டுள்ளன, ${qualityCheck} தரச் சோதனையில் மற்றும் ${completed} முடிந்துள்ளன.`
        : `Production status: ${inProgress} batches in progress, ${planned} planned, ${qualityCheck} in quality check, and ${completed} completed.`;

      return res.json({
        success: true,
        intent,
        requiresConfirmation: false,
        spokenText,
        replyLanguage: isTamil ? 'ta-IN' : 'en-IN',
        data: { planned, inProgress, qualityCheck, completed, total: batches.length },
        navigateTo: '/production',
      });
    }

    if (intent === 'create_order') {
      if (!['admin', 'production_manager'].includes(role)) {
        return res.status(403).json({
          success: false,
          intent,
          spokenText: isTamil
            ? 'மன்னிக்கவும், புதிய ஆர்டர் சேர்க்க உங்களுக்கு அனுமதி இல்லை.'
            : 'Access denied. Only Admins or Production Managers can create orders.',
          replyLanguage: isTamil ? 'ta-IN' : 'en-IN',
        });
      }

      const [products, customers] = await Promise.all([
        Product.find({ active: true }),
        Customer.find(),
      ]);

      const qty = entities.quantity || 10;
      const matchedProduct =
        products.find((p) =>
          entities.productHint
            ? p.name.toLowerCase().includes(entities.productHint.toLowerCase())
            : false
        ) || products[0];

      const defaultCustomer = customers[0];
      if (!matchedProduct || !defaultCustomer) {
        return res.status(400).json({
          success: false,
          spokenText: 'Cannot prepare order: missing products or customers in database.',
        });
      }

      const preview = {
        actionType: 'CREATE_ORDER',
        customerId: defaultCustomer._id,
        customerName: defaultCustomer.name,
        productId: matchedProduct._id,
        productName: matchedProduct.name,
        quantity: qty,
        unitPrice: matchedProduct.unitPrice,
        estimatedTotal: qty * matchedProduct.unitPrice,
        dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      };

      const spokenText = isTamil
        ? `${defaultCustomer.name} வாடிக்கையாளருக்கு ${qty} ${taProduct(matchedProduct.name)} (₹${preview.estimatedTotal}) புதிய ஆர்டர் சேர்க்க உறுதிப்படுத்தவும்.`
        : `Please confirm creating a new order for ${qty} x ${matchedProduct.name} (₹${preview.estimatedTotal}) for ${defaultCustomer.name}.`;

      return res.json({
        success: true,
        intent,
        requiresConfirmation: true,
        pendingAction: preview,
        spokenText,
        replyLanguage: isTamil ? 'ta-IN' : 'en-IN',
      });
    }

    // Unknown / general help intent
    const spokenText = isTamil
      ? 'என்னால் ஆர்டர்கள், கையிருப்பு, வருகைப்பதிவு, உற்பத்தி நிலை, மற்றும் நிலுவை ஊதியம் பற்றி உதவ முடியும்.'
      : 'I can check orders, stock levels, artisan attendance, production status, pending payments, or help create an order.';

    return res.json({
      success: true,
      intent: 'help',
      requiresConfirmation: false,
      spokenText,
      replyLanguage: isTamil ? 'ta-IN' : 'en-IN',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/voice/confirm (executes confirmed write actions with strict RBAC)
router.post('/confirm', protect, async (req, res) => {
  try {
    const { actionType, customerId, productId, quantity, dueDate, language = 'ta-IN' } = req.body;
    const isTamil = language === 'ta-IN';

    if (actionType === 'CREATE_ORDER') {
      if (!['admin', 'production_manager'].includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: 'Authorization failed: only Admin or Production Manager can create orders.',
        });
      }

      const [customer, product] = await Promise.all([
        Customer.findById(customerId),
        Product.findById(productId),
      ]);
      if (!customer || !product) {
        return res.status(404).json({ success: false, message: 'Customer or Product not found' });
      }

      const qty = Math.max(1, Number(quantity) || 1);
      const totalAmount = product.unitPrice * qty;
      const count = await Order.countDocuments();
      const orderNumber = `ORD-2026-${String(count + 101).padStart(3, '0')}`;
      const invoiceNumber = `INV-2026-${String(count + 101).padStart(3, '0')}`;

      const order = await Order.create({
        orderNumber,
        invoiceNumber,
        customer: customer._id,
        items: [
          {
            product: product._id,
            productName: product.name,
            quantity: qty,
            unitPrice: product.unitPrice,
            lineTotal: totalAmount,
          },
        ],
        totalAmount,
        dueDate: dueDate ? new Date(dueDate) : new Date(Date.now() + 7 * 86400000),
        notes: 'Created via Voice Assistant with user confirmation',
        createdBy: req.user._id,
      });

      await Notification.create({
        title: `Voice Order Created: ${orderNumber}`,
        message: `${qty}x ${product.name} for ${customer.name} (₹${totalAmount.toLocaleString('en-IN')}).`,
        type: 'order',
        severity: 'info',
        relatedEntity: { kind: 'Order', id: order._id.toString() },
      });

      const spokenText = isTamil
        ? `ஆர்டர் ${orderNumber} வெற்றிகரமாக சேர்க்கப்பட்டது.`
        : `Order ${orderNumber} has been created successfully.`;

      return res.status(201).json({
        success: true,
        spokenText,
        replyLanguage: isTamil ? 'ta-IN' : 'en-IN',
        order,
        navigateTo: '/orders',
      });
    }

    res.status(400).json({ success: false, message: 'Unsupported action type' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
