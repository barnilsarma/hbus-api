import { Schema, model } from 'mongoose';
export const rolePriority = {
    A: 4,
    B: 3,
    C: 2,
    D: 1,
};
const UserSchema = new Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true,
    },
    role: {
        type: String,
        required: true,
        enum: ['A', 'B', 'C', 'D'],
        default: 'D',
    },
    location: {
        type: Schema.Types.ObjectId,
        ref: 'Location', // Schema definition
    },
    viewaccess: {
        type: [String],
        default: [],
    },
    editaccess: {
        type: [String],
        default: [],
    },
}, {
    timestamps: true,
});
export const User = model('User', UserSchema);
export default User;
