import { Schema, model } from 'mongoose';
// 2. Schema definition
const LocationSchema = new Schema({
    name: {
        type: String,
        required: [true, 'Location name is required'],
        trim: true,
        maxlength: [100, 'Name cannot exceed 100 characters']
    },
    address: {
        type: String,
        trim: true,
        default: undefined
    },
    users: [
        {
            type: Schema.Types.ObjectId,
            ref: 'User'
        }
    ]
}, {
    timestamps: true // Automatically manages createdAt and updatedAt
});
// 3. Indexes (Optional: enhances query performance on 'name')
LocationSchema.index({ name: 1 });
// 4. Model Creation & Export
export const Location = model('Location', LocationSchema);
export default Location;
