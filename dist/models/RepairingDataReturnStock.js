import { Schema, model } from 'mongoose';
const RepairingDataReturnStockSchema = new Schema({
    kva: { type: String, required: true, trim: true },
    stock: { type: Number, required: true, default: 0 },
}, { timestamps: true });
export const RepairingDataReturnStock = model('RepairingDataReturnStock', RepairingDataReturnStockSchema);
