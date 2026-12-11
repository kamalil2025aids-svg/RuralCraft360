import mongoose from 'mongoose';

const artisanSchema = new mongoose.Schema(
  {
    artisanId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    profilePhoto: { type: String, default: '' },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    village: { type: String, required: true, trim: true },
    craftGroup: { type: String, default: 'Chettinad Eco-Bag Weavers', trim: true },
    skills: [{ type: String, trim: true }],
    dailyRate: { type: Number, default: 450, min: 0 },
    status: { type: String, enum: ['active', 'on_leave', 'inactive'], default: 'active' },
    joinedDate: { type: Date, default: Date.now },
    userRef: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Artisan', artisanSchema);
