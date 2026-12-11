import Inventory from '../models/Inventory.js';
import Notification from '../models/Notification.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';

/**
 * Generates or resolves low-stock notifications based on current Inventory vs Material reorderLevel.
 */
export const syncLowStockNotifications = async () => {
  const inventories = await Inventory.find().populate('material');
  for (const inv of inventories) {
    if (!inv.material) continue;
    const isLow = inv.currentStock <= inv.material.reorderLevel;
    const existing = await Notification.findOne({
      type: 'low_stock',
      'relatedEntity.id': inv.material._id.toString(),
      read: false,
    });

    if (isLow && !existing) {
      await Notification.create({
        title: `Low Stock Alert: ${inv.material.name}`,
        message: `${inv.material.name} stock is ${inv.currentStock} ${inv.material.unit} (reorder threshold: ${inv.material.reorderLevel} ${inv.material.unit}).`,
        type: 'low_stock',
        severity: inv.currentStock === 0 ? 'critical' : 'warning',
        relatedEntity: { kind: 'Material', id: inv.material._id.toString() },
        targetRoles: ['admin', 'production_manager'],
        isDemo: inv.isDemo,
      });
    } else if (!isLow && existing) {
      existing.read = true;
      await existing.save();
    }
  }
};

/**
 * Computes raw material requirements for upcoming orders (pending & in_production)
 * and compares against current inventory stock.
 */
export const computeUpcomingMaterialRequirements = async () => {
  const upcomingOrders = await Order.find({
    status: { $in: ['pending', 'in_production'] },
  }).populate('items.product');

  const inventories = await Inventory.find().populate('material');
  const stockByMaterialId = new Map();
  for (const inv of inventories) {
    if (!inv.material) continue;
    stockByMaterialId.set(inv.material._id.toString(), {
      materialId: inv.material._id.toString(),
      materialCode: inv.material.materialCode,
      materialName: inv.material.name,
      unit: inv.material.unit,
      unitCost: inv.material.unitCost,
      reorderLevel: inv.material.reorderLevel,
      currentStock: inv.currentStock,
      requiredStock: 0,
      breakdown: [],
    });
  }

  for (const order of upcomingOrders) {
    for (const item of order.items) {
      let product = item.product;
      if (!product || !product.materialsRequired) {
        product = await Product.findById(item.product);
      }
      if (!product) continue;

      for (const reqMat of product.materialsRequired) {
        const key = reqMat.material.toString();
        const entry = stockByMaterialId.get(key);
        if (!entry) continue;
        const needed = Number((reqMat.quantityPerUnit * item.quantity).toFixed(2));
        entry.requiredStock = Number((entry.requiredStock + needed).toFixed(2));
        entry.breakdown.push({
          orderNumber: order.orderNumber,
          productName: product.name,
          orderQty: item.quantity,
          materialNeeded: needed,
        });
      }
    }
  }

  const results = Array.from(stockByMaterialId.values()).map((entry) => {
    const shortage = Number(Math.max(0, entry.requiredStock - entry.currentStock).toFixed(2));
    const surplus = Number(Math.max(0, entry.currentStock - entry.requiredStock).toFixed(2));
    return {
      ...entry,
      shortage,
      surplus,
      status: shortage > 0 ? 'shortage' : entry.currentStock <= entry.reorderLevel ? 'low' : 'sufficient',
      estimatedRestockCost: Number((shortage * entry.unitCost).toFixed(2)),
    };
  });

  return results;
};

/**
 * Deducts inventory for a production batch when materials are consumed.
 */
export const deductMaterialsForProduction = async (production) => {
  if (production.materialsDeducted) return { deducted: false, warnings: [] };
  const product = await Product.findById(production.product);
  if (!product) return { deducted: false, warnings: ['Product not found'] };

  const warnings = [];
  const consumedList = [];

  for (const reqMat of product.materialsRequired) {
    const qtyNeeded = Number((reqMat.quantityPerUnit * production.targetQuantity).toFixed(2));
    const inv = await Inventory.findOne({ material: reqMat.material }).populate('material');
    if (!inv) {
      warnings.push(`No inventory record for ${reqMat.materialName}`);
      continue;
    }

    const actualDeduct = Math.min(inv.currentStock, qtyNeeded);
    if (inv.currentStock < qtyNeeded) {
      warnings.push(
        `Insufficient ${reqMat.materialName}: needed ${qtyNeeded} ${reqMat.unit}, available ${inv.currentStock} ${reqMat.unit}`
      );
    }

    inv.currentStock = Number(Math.max(0, inv.currentStock - qtyNeeded).toFixed(2));
    inv.consumptionHistory.push({
      quantity: actualDeduct,
      productionBatch: production.batchNumber,
      consumedAt: new Date(),
      note: `Consumed for ${production.targetQuantity}x ${product.name}`,
    });
    await inv.save();

    consumedList.push({
      material: reqMat.material,
      materialName: reqMat.materialName,
      quantity: qtyNeeded,
      unit: reqMat.unit,
    });
  }

  production.materialsConsumed = consumedList;
  production.materialsDeducted = true;
  await production.save();
  await syncLowStockNotifications();

  return { deducted: true, warnings };
};
