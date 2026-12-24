import { Schema, model } from 'mongoose';
var BookingStatus;
(function (BookingStatus) {
    BookingStatus["BOOKING"] = "BOOKING";
    BookingStatus["DELIVERED"] = "DELIVERED";
    BookingStatus["CANCELLED"] = "CANCELLED";
})(BookingStatus || (BookingStatus = {}));
const BookingSchema = new Schema({
    date: {
        type: Date,
        required: true,
        default: Date.now,
    },
    status: {
        type: String,
        enum: Object.values(BookingStatus),
        default: BookingStatus.BOOKING
    },
    KvaDesign: {
        type: String,
        required: true,
        trim: true,
    },
    qty: {
        type: Number,
        required: true,
        min: 1,
    },
    cutsomer: {
        type: String,
        required: true,
        trim: true,
    },
    address: {
        type: String,
        trim: true,
    },
    contact: {
        type: String,
        trim: true,
    },
    advancePayment: {
        type: Number,
        min: 0,
    },
    remarks: {
        type: String,
        trim: true,
    },
    location: {
        type: Schema.Types.ObjectId,
        ref: 'Location'
    }
}, {
    timestamps: true,
});
export const BookingModel = model('Booking', BookingSchema);
