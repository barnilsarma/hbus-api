import { Schema, model } from 'mongoose';
const RejectionEntrySchema = new Schema({
    timestamp: { type: Date, default: Date.now },
    email: { type: String, required: true, trim: true },
    kva: { type: String, required: true, trim: true },
    coreRejectionKG: { type: Number, required: true, default: 0 },
    lvConductorRejectionKG: { type: Number, required: true, default: 0 },
    hvConductorRejectionKG: { type: Number, required: true, default: 0 },
    remarks_enter_purchase_no: { type: String, required: true, trim: true },
    oilRejectionLtr: { type: Number, required: true, default: 0 },
    remarks: { type: String, trim: true },
}, { timestamps: true });
export const RejectionEntry = model('RejectionEntry', RejectionEntrySchema);
