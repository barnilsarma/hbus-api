import { Schema, model } from 'mongoose';
const StockAdjustmentEntrySchema = new Schema({
    email: { type: String, required: true, trim: true },
    kva: { type: String, required: true, trim: true },
    core: { type: Number, required: true, default: 0 },
    ltConductor: { type: Number, required: true, default: 0 },
    htConductor: { type: Number, required: true, default: 0 },
    remarks: { type: String, trim: true },
}, { timestamps: true });
export const StockAdjustmentEntry = model('StockAdjustmentEntry', StockAdjustmentEntrySchema);
