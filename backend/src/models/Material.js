import mongoose from 'mongoose';

const materialSchema = new mongoose.Schema(
  {
    materialCode: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['fabric', 'thread', 'dye', 'accessory', 'packaging'],
      default: 'fabric',
    },
    unit: {
      type: String,
      enum: ['kg', 'meters', 'pieces', 'liters', 'spools'],
      required: true,
    },
    unitCost: { type: Number, required: true, min: 0 },
    reorderLevel: { type: Number, required: true, min: 0 },
    supplierName: { type: String, default: '' },
    supplierPhone: { type: String, default: '' },
    recyclableOffcut: { type: Boolean, default: true },
    wasteReuseIdeas: [{ type: String }],
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Material', materialSchema);
