import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    paymentNumber: { type: String, required: true, unique: true, trim: true },
    artisan: { type: mongoose.Schema.Types.ObjectId, ref: 'Artisan', required: true },
    periodStart: { type: Date, required: true },
    periodEnd: { type: Date, required: true },
    completedUnits: { type: Number, required: true, min: 0 },
    ratePerUnit: { type: Number, required: true, min: 0 },
    bonusAmount: { type: Number, default: 0, min: 0 },
    amount: { type: Number, required: true, min: 0 },
    workDescription: { type: String, default: 'Handcrafted Eco-Bag Batch Production' },
    status: { type: String, enum: ['pending', 'approved', 'paid'], default: 'pending' },
    paymentMethod: { type: String, enum: ['bank_transfer', 'upi', 'cash'], default: 'upi' },
    paidAt: { type: Date, default: null },
    statementNotes: { type: String, default: '' },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Payment', paymentSchema);
