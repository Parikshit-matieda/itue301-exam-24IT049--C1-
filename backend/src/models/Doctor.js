import mongoose from 'mongoose';

const doctorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Doctor name is required.'],
      trim: true,
      maxlength: [80, 'Doctor name must be at most 80 characters.'],
    },
    specialization: {
      type: String,
      required: [true, 'Specialization is required.'],
      trim: true,
      enum: {
        values: ['Cardiology', 'Dermatology', 'Orthopaedics', 'General Medicine', 'Paediatrics'],
        message: 'Specialization is not part of the hospital directory.',
      },
    },
    consultationFee: {
      type: Number,
      required: [true, 'Consultation fee is required.'],
      min: [0, 'Consultation fee cannot be negative.'],
      max: [100000, 'Consultation fee is unreasonably high.'],
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Backs the public doctor directory listing.
doctorSchema.index({ isAvailable: 1, name: 1 });

export const Doctor = mongoose.model('Doctor', doctorSchema);
