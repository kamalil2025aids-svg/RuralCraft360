import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema(
  {
    artisan: { type: mongoose.Schema.Types.ObjectId, ref: 'Artisan', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    status: { type: String, enum: ['present', 'absent', 'half_day'], required: true },
    hoursWorked: { type: Number, default: 8, min: 0, max: 16 },
    taskNotes: { type: String, default: '' },
    markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

attendanceSchema.index({ artisan: 1, date: 1 }, { unique: true });

export default mongoose.model('Attendance', attendanceSchema);
