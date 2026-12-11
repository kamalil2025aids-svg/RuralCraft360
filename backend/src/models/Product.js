import mongoose from 'mongoose';

const materialRequirementSchema = new mongoose.Schema(
  {
    material: { type: mongoose.Schema.Types.ObjectId, ref: 'Material', required: true },
    materialName: { type: String, required: true },
    quantityPerUnit: { type: Number, required: true, min: 0.001 },
    unit: { type: String, required: true },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    productCode: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, default: 'Handmade Eco-Friendly Bags', trim: true },
    unitPrice: { type: Number, required: true, min: 1 },
    laborRatePerUnit: { type: Number, required: true, min: 1 },
    craftTimeHours: { type: Number, default: 1.5, min: 0.1 },
    description: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    manufacturingVillage: { type: String, default: 'Chettinad Cluster' },
    materialsRequired: [materialRequirementSchema],
    active: { type: Boolean, default: true },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Product', productSchema);
