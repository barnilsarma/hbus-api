import { Schema, model } from 'mongoose';
const ProductionFlorSchema = new Schema({
    kva: { type: String, required: true, unique: true, trim: true },
    tank: { type: Number, default: 0 },
    coreAssemblyStock: { type: Number, default: 0 },
    lvCoilStock: { type: Number, default: 0 },
    hvCoilStock: { type: Number, default: 0 },
    coilAssembly: { type: Number, default: 0 },
    boxup: { type: Number, default: 0 },
    rtd: { type: Number, default: 0 },
    tankOnlyFabrication: { type: Number, default: 0 },
}, { timestamps: true });
export const ProductionFlor = model('ProductionFlor', ProductionFlorSchema);
