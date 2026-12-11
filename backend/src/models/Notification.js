import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['low_stock', 'order', 'production', 'quality', 'payment', 'system'],
      default: 'system',
    },
    severity: { type: String, enum: ['info', 'warning', 'critical'], default: 'info' },
    relatedEntity: {
      kind: { type: String, default: '' },
      id: { type: String, default: '' },
    },
    read: { type: Boolean, default: false },
    targetRoles: {
      type: [String],
      default: ['admin', 'production_manager'],
    },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Notification', notificationSchema);
