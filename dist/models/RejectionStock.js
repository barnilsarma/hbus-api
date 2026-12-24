import { Schema, model } from 'mongoose';
const RejectionStockSchema = new Schema({
    kva: { type: String, required: true, trim: true },
    core: { type: Number, default: 0 },
    lvConductor: { type: Number, default: 0 },
    hvConductor: { type: Number, default: 0 },
    oil: { type: Number, default: 0 },
}, { timestamps: true });
export const RejectionStock = model('RejectionStock', RejectionStockSchema);
