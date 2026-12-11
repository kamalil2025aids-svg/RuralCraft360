import mongoose from 'mongoose';

const consumedMaterialSchema = new mongoose.Schema(
  {
    material: { type: mongoose.Schema.Types.ObjectId, ref: 'Material' },
    materialName: { type: String, required: true },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true },
  },
  { _id: false }
);

const productionSchema = new mongoose.Schema(
  {
    batchNumber: { type: String, required: true, unique: true, trim: true },
    qrCodeId: { type: String, required: true, unique: true, trim: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    assignedArtisans: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Artisan' }],
    artisanGroupName: { type: String, default: 'Chettinad Artisan Collective' },
    manufacturingVillage: { type: String, default: 'Chettinad Cluster' },
    targetQuantity: { type: Number, required: true, min: 1 },
    completedQuantity: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['planned', 'in_progress', 'quality_check', 'completed'],
      default: 'planned',
    },
    startDate: { type: Date, default: Date.now },
    targetDate: { type: Date, required: true },
    completedDate: { type: Date, default: null },
    materialsConsumed: [consumedMaterialSchema],
    materialsDeducted: { type: Boolean, default: false },
    notes: { type: String, default: '' },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Production', productionSchema);
