import { Schema, model } from 'mongoose';
const RawMaterialSchema = new Schema({
    name: { type: String, required: true, trim: true },
    unit: { type: String, trim: true },
    quantity: { type: Number, default: 0 },
}, { timestamps: true });
export const RawMaterial = model('RawMaterial', RawMaterialSchema);
