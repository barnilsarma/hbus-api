import { Schema, model, Types } from 'mongoose';
import './Location';
import './Item';
const PurchaseSchema = new Schema({
    id: {
        type: Schema.Types.ObjectId,
        default: () => new Types.ObjectId(),
    },
    PONumber: {
        type: String,
        required: true,
        unique: true,
        trim: true,
    },
    supplier: {
        type: String,
        trim: true,
    },
    supplierAddress: {
        type: String,
        trim: true,
    },
    supplierState: {
        type: String,
        trim: true,
    },
    supplierStateCode: {
        type: Number,
    },
    gstn: {
        type: String,
        trim: true,
    },
    items: [
        {
            type: Schema.Types.ObjectId,
            ref: 'Item',
        },
    ],
    location: {
        type: Schema.Types.ObjectId,
        ref: 'Location',
        required: true,
    },
    date: {
        type: Date,
        default: Date.now,
    },
    status: {
        type: String,
        enum: ['INCOMPLETE', 'DELAYED', 'COMPLETE'],
        default: 'INCOMPLETE',
    },
    invoicenumber: {
        type: String,
        trim: true,
    },
    invoicedate: {
        type: Date,
    },
    receiptdate: {
        type: String,
        trim: true,
    },
}, {
    timestamps: true,
});
export const Purchase = model('Purchase', PurchaseSchema);
