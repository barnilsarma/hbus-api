import { Schema, model } from 'mongoose';
const RepairingDataRepairingStockSchema = new Schema({
    kva: { type: String, required: true, trim: true },
    stock: { type: Number, required: true, default: 0 },
    lvCoil: { type: Number, required: true, default: 0 },
    hvCoil: { type: Number, required: true, default: 0 },
    oil: { type: Number, required: true, default: 0 },
}, { timestamps: true });
export const RepairingDataRepairingStock = model('RepairingDataRepairingStock', RepairingDataRepairingStockSchema);
