import mongoose from 'mongoose';

const purchaseRecordSchema = new mongoose.Schema(
  {
    quantity: { type: Number, required: true, min: 0.01 },
    unitCost: { type: Number, default: 0 },
    totalCost: { type: Number, default: 0 },
    supplier: { type: String, default: '' },
    purchasedAt: { type: Date, default: Date.now },
    note: { type: String, default: '' },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { _id: false }
);

const consumptionRecordSchema = new mongoose.Schema(
  {
    quantity: { type: Number, required: true, min: 0.01 },
    productionBatch: { type: String, default: '' },
    consumedAt: { type: Date, default: Date.now },
    note: { type: String, default: '' },
  },
  { _id: false }
);

const inventorySchema = new mongoose.Schema(
  {
    material: { type: mongoose.Schema.Types.ObjectId, ref: 'Material', required: true, unique: true },
    currentStock: { type: Number, required: true, default: 0, min: 0 },
    reservedStock: { type: Number, default: 0, min: 0 },
    warehouseLocation: { type: String, default: 'Main Village Store' },
    lastRestockedAt: { type: Date, default: Date.now },
    purchaseHistory: [purchaseRecordSchema],
    consumptionHistory: [consumptionRecordSchema],
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Inventory', inventorySchema);
