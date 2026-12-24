import { Schema, model } from 'mongoose';
const PerJobDataSchema = new Schema({
    kva: { type: String, required: true, unique: true, trim: true },
    coreCode: { type: String, required: true, trim: true },
    lvConductorCode: { type: String, required: true, trim: true },
    hvConductorCode: { type: String, required: true, trim: true },
    corePerJobKG: { type: Number, required: true, default: 0 },
    lvConductorPerJobKG: { type: Number, required: true, default: 0 },
    hvConductorPerJobKG: { type: Number, required: true, default: 0 },
    oilConsumptionPerJob: { type: Number, required: true, default: 0 },
    radiatorCode: { type: String, required: true, trim: true },
    radiatorPerJob: { type: Number, required: true, default: 0 },
    lvConductorSize: { type: String, required: true, trim: true },
    hvConductorSize: { type: String, required: true, trim: true },
    widthWithRadiator: { type: Number, required: true, default: 0 },
    length: { type: Number, required: true, default: 0 },
    height: { type: Number, required: true, default: 0 },
    weightKG: { type: Number, required: true, default: 0 },
    blankTankWeight: { type: Number, required: true, default: 0 },
    yellow: { type: String, trim: true },
    manualIdea: { type: String, trim: true },
}, { timestamps: true });
export const PerJobData = model('PerJobData', PerJobDataSchema);
export const PerjobData = PerJobData;
