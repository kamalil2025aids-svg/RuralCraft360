import mongoose from 'mongoose';

const qualityInspectionSchema = new mongoose.Schema(
  {
    inspectionCode: { type: String, required: true, unique: true, trim: true },
    production: { type: mongoose.Schema.Types.ObjectId, ref: 'Production', required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    batchNumber: { type: String, required: true },
    inspector: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    inspectorName: { type: String, default: 'Quality Supervisor' },
    imageUrl: { type: String, default: '' },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    defectsFound: [{ type: String }],
    notes: { type: String, default: '' },
    inspectedAt: { type: Date, default: Date.now },
    aiPrecheck: {
      performed: { type: Boolean, default: false },
      mode: { type: String, default: 'manual_prototype' },
      disclaimer: { type: String, default: '' },
      brightness: { type: Number, default: null },
      sharpness: { type: Number, default: null },
      contrast: { type: Number, default: null },
      resolution: { type: String, default: '' },
      automatedPrecheckPassed: { type: Boolean, default: null },
    },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('QualityInspection', qualityInspectionSchema);
