import { Schema, model } from 'mongoose';
const DispatchAccessorySchema = new Schema({
    item: {
        type: Schema.Types.ObjectId,
        ref: 'Item',
        required: true,
    },
    quantity: {
        type: Number,
        required: true,
        min: 0,
    },
}, { _id: false });
const DispatchSchema = new Schema({
    type: {
        type: String,
        required: true,
        trim: true,
    },
    challanNo: {
        type: String,
        required: true,
        trim: true,
    },
    invoiceNo: {
        type: String,
        required: false,
        trim: true,
    },
    dateOfDelivery: {
        type: Date,
        required: true,
    },
    description: {
        type: String,
        required: true,
        trim: true,
    },
    item: {
        type: Schema.Types.ObjectId,
        ref: 'Item',
    },
    quantity: {
        type: Number,
        required: false,
        min: 0,
    },
    HSNCode: {
        type: String,
        required: false,
        trim: true,
    },
    new: {
        type: String,
        required: false,
        trim: true,
    },
    REP: {
        type: String,
        required: false,
        trim: true,
    },
    DTRSerialNo: {
        type: String,
        required: false,
        trim: true,
    },
    rate: {
        type: Number,
        required: false,
    },
    gstno: {
        type: String,
        required: false,
        trim: true,
    },
    vehicleDetails: {
        type: String,
        required: false,
        trim: true,
    },
    partyName: {
        type: String,
        required: false,
        trim: true,
    },
    destination: {
        type: String,
        required: false,
        trim: true,
    },
    location: {
        type: Schema.Types.ObjectId,
        ref: 'Location'
    },
    accessories: [DispatchAccessorySchema],
    trwrprintstatus: { type: String, trim: true },
    NEW2: { type: String, trim: true },
    REP2: { type: String, trim: true },
    remarks2: { type: String, trim: true },
    receivingcopystatus: { type: String, trim: true },
    purchaseorderno2: { type: String, trim: true },
    purchaseorderdate2: { type: Date },
    qty2: { type: Number, min: 0 },
}, {
    timestamps: true,
    optimisticConcurrency: true,
});
export const Dispatch = model('Dispatch', DispatchSchema);
