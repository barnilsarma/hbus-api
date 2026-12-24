import { Schema, model } from 'mongoose';
const DailyProdSchema = new Schema({
    timestamp: { type: Date, default: Date.now },
    operator: { type: String, required: true, trim: true },
    kva: { type: String, required: true, trim: true },
    tank: { type: Number, required: true, default: 0 },
    coreAssemblyDone: { type: Number, required: true, default: 0 },
    lvCoilWinding: { type: Number, required: true, default: 0 },
    hvCoilWinding: { type: Number, required: true, default: 0 },
    coilAssembly: { type: Number, required: true, default: 0 },
    boxupDone: { type: Number, required: true, default: 0 },
    testingDone: { type: Number, required: true, default: 0 },
    email: { type: String, required: true, trim: true },
    remarks: { type: String, trim: true },
    date: Date,
    paint: { type: Number, default: 0 },
    coreJobNo: { type: String, trim: true },
    lvJobNo: { type: String, trim: true },
    hvJobNo: { type: String, trim: true },
    coilJobNo: { type: String, trim: true },
    boxupJobNo: { type: String, trim: true },
}, { timestamps: true });
export const DailyProd = model('DailyProd', DailyProdSchema);
