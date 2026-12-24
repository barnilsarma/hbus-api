import { Item } from '../../models/Item';
export const getItems = async (_req, res) => {
    try {
        const items = await Item.find();
        res.json(items);
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
};
export const getItemById = async (req, res) => {
    try {
        const item = await Item.findById(req.params.id);
        if (!item) {
            return res.status(404).json({ message: 'Item not found' });
        }
        res.json(item);
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
};
export const getItemByMCode = async (req, res) => {
    try {
        const item = await Item.findOne({ mcode: req.params.mcode });
        if (!item) {
            return res.status(404).json({ message: 'Item not found' });
        }
        res.json(item);
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
};
export const getItemsByLocation = async (req, res) => {
    try {
        const items = await Item.find({ location: req.params.locationId });
        res.json(items);
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
};
export const createItem = async (req, res) => {
    try {
        const { type, mcode, description, invoiceNumber, gst, unit, rate, qty, newQty, qty_in_job, location, locationID, } = req.body;
        if (!type || !mcode || !description || gst === undefined || !unit || rate === undefined || qty === undefined) {
            return res.status(400).json({
                message: 'All item fields (type, mcode, description, gst, unit, rate, qty) are required',
            });
        }
        const newItem = new Item({
            type,
            mcode,
            description,
            ...(typeof invoiceNumber === 'string' ? { invoiceNumber: invoiceNumber.trim() } : {}),
            gst: Number(gst),
            unit,
            rate: Number(rate),
            qty: Number(qty) || 0,
            newQty: Number(newQty) || 0,
            ...(qty_in_job !== undefined ? { qty_in_job: Number(qty_in_job) } : {}),
            location: location || locationID,
            receivedqtyNew: 0,
            receivedqtyOriginal: 0
        });
        await newItem.save();
        res.status(201).json(newItem);
    }
    catch (error) {
        res.status(400).json({ message: error.message });
    }
};
export const updateItem = async (req, res) => {
    try {
        const { type, description, invoiceNumber, gst, unit, rate, qty, newQty, qty_in_job, location, receivedqtyNew, } = req.body;
        const item = await Item.findById(req.params.id);
        if (!item) {
            return res.status(404).json({ message: 'Item not found' });
        }
        if (type !== undefined)
            item.type = type;
        if (description !== undefined)
            item.description = description;
        if (invoiceNumber !== undefined) {
            item.invoiceNumber = invoiceNumber === null ? undefined : String(invoiceNumber).trim();
        }
        if (gst !== undefined)
            item.gst = Number(gst);
        if (unit !== undefined)
            item.unit = unit;
        if (rate !== undefined)
            item.rate = Number(rate);
        if (qty !== undefined)
            item.qty = Number(qty);
        if (location !== undefined)
            item.location = location;
        if (newQty !== undefined)
            item.newQty = Number(newQty);
        if (qty_in_job !== undefined)
            item.qty_in_job = Number(qty_in_job);
        if (receivedqtyNew !== undefined)
            item.receivedqtyNew = Number(receivedqtyNew);
        await item.save();
        res.json(item);
    }
    catch (error) {
        res.status(400).json({ message: error.message });
    }
};
export const updateReceivedQty = async (req, res) => {
    try {
        const { receivedqtyNew } = req.body;
        const item = await Item.findById(req.params.id);
        if (!item) {
            return res.status(404).json({ message: 'Item not found' });
        }
        if (receivedqtyNew === undefined) {
            return res.status(400).json({ message: 'receivedqtyNew is required' });
        }
        if (receivedqtyNew < 0) {
            return res.status(400).json({ message: 'receivedqtyNew cannot be negative' });
        }
        if (receivedqtyNew > item.newQty) {
            return res.status(400).json({ message: 'Received Quantity cannot be greater than Newly placed order' });
        }
        item.receivedqtyOriginal = item.receivedqtyNew ?? 0;
        item.receivedqtyNew = Number(receivedqtyNew);
        item.qty = item.qty + item.receivedqtyNew - item.receivedqtyOriginal;
        await item.save();
        res.json(item);
    }
    catch (error) {
        res.status(400).json({ message: error.message });
    }
};
export const deleteItem = async (req, res) => {
    try {
        const item = await Item.findByIdAndDelete(req.params.id);
        if (!item) {
            return res.status(404).json({ message: 'Item not found' });
        }
        res.status(204).send();
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
};
