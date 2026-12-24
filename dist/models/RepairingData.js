import { Schema, model } from 'mongoose';
const RepairingDataSchema = new Schema({
    timestamp: { type: Date, default: Date.now },
    email: { type: String, required: true, trim: true },
    kva: { type: String, required: true, trim: true },
    totalRepairing: { type: Number, required: true, default: 0 },
    workDetailsWithDTRSNo: { type: String, trim: true },
    operator: { type: String, required: true, trim: true },
    lvCoilChanged: { type: Number, default: 0 },
    hvCoilChanged: { type: Number, default: 0 },
    newOilUsing: { type: Number, default: 0 },
    remarks: { type: String, trim: true },
}, { timestamps: true });
export const RepairingData = model('RepairingData', RepairingDataSchema);
