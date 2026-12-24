import { Schema, model } from 'mongoose';
const OrderEntrySchema = new Schema({
    material: { type: String, enum: ['CORE', 'LV CONDUCTOR', 'HV CONDUCTOR'], required: true },
    kva: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, trim: true },
    description: { type: String, trim: true },
    qty: { type: Number, required: true, default: 0 },
    qtyinjob: { type: Number, required: true, default: 0 },
    location: { type: Schema.Types.ObjectId, ref: 'Location' },
}, { timestamps: true });
export const OrderEntry = model('OrderEntry', OrderEntrySchema);
