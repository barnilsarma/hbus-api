import { Types } from 'mongoose';
import { Dispatch } from '../../models/Dispatch';
import { Item } from '../../models/Item';
import { ensureDerivedStockRows, syncAllDerivedModels } from '../stock/stockCalculations';
class DispatchError extends Error {
    constructor(message, status) {
        super(message);
        this.status = status;
        this.name = 'DispatchError';
    }
}
const normalizeInvoiceNo = (invoiceNo) => {
    if (invoiceNo === undefined || invoiceNo === null) {
        return undefined;
    }
    if (typeof invoiceNo !== 'string') {
        throw new DispatchError('invoiceNo must be a string', 400);
    }
    return invoiceNo.trim() || undefined;
};
const readQuantity = (value, fieldName, allowZero = false) => {
    const quantity = typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')
        ? Number(value)
        : Number.NaN;
    if (!Number.isFinite(quantity) || quantity < 0 || (!allowZero && quantity === 0)) {
        throw new DispatchError(`${fieldName} must be a number ${allowZero ? 'greater than or equal to zero' : 'greater than zero'}`, 400);
    }
    return quantity;
};
const itemIdFrom = (reference) => {
    if (typeof reference === 'string' || reference instanceof Types.ObjectId) {
        return Types.ObjectId.isValid(reference) ? reference.toString() : undefined;
    }
    if (reference && typeof reference === 'object' && '_id' in reference) {
        const id = reference._id;
        if (typeof id === 'string' || id instanceof Types.ObjectId) {
            return Types.ObjectId.isValid(id) ? id.toString() : undefined;
        }
    }
    return undefined;
};
const resolveItem = async (reference) => {
    if (typeof reference !== 'string' && !(reference instanceof Types.ObjectId)) {
        if (reference && typeof reference === 'object' && '_id' in reference) {
            return resolveItem(reference._id);
        }
        throw new DispatchError('Each dispatched item must be identified by item ID or mcode', 400);
    }
    const value = reference.toString().trim();
    if (!value) {
        throw new DispatchError('Item ID or mcode cannot be empty', 400);
    }
    const item = Types.ObjectId.isValid(value)
        ? await Item.findById(value)
        : await Item.findOne({ mcode: value });
    if (!item) {
        throw new DispatchError(`Item '${value}' not found`, 404);
    }
    return item;
};
const resolveAccessories = async (value) => {
    if (!Array.isArray(value)) {
        throw new DispatchError('accessories must be an array of { item, quantity } entries', 400);
    }
    return Promise.all(value.map(async (accessory, index) => {
        if (!accessory || typeof accessory !== 'object') {
            throw new DispatchError(`accessories[${index}] must include an item and quantity`, 400);
        }
        const entry = accessory;
        const reference = entry.item ?? entry.itemId ?? entry.mcode;
        const item = await resolveItem(reference);
        return {
            item: item._id,
            quantity: readQuantity(entry.quantity, `accessories[${index}].quantity`, true),
        };
    }));
};
const inventoryFor = (item, quantity, accessories) => {
    const inventory = new Map();
    const itemId = itemIdFrom(item);
    if (itemId && typeof quantity === 'number' && quantity > 0) {
        inventory.set(itemId, quantity);
    }
    if (Array.isArray(accessories)) {
        for (const accessory of accessories) {
            if (!accessory || typeof accessory !== 'object')
                continue;
            const entry = accessory;
            const accessoryId = itemIdFrom(entry.item);
            if (!accessoryId || typeof entry.quantity !== 'number' || entry.quantity <= 0)
                continue;
            inventory.set(accessoryId, (inventory.get(accessoryId) ?? 0) + entry.quantity);
        }
    }
    return inventory;
};
const stockDeltas = (before, after) => {
    const deltas = new Map();
    for (const itemId of new Set([...before.keys(), ...after.keys()])) {
        const delta = (after.get(itemId) ?? 0) - (before.get(itemId) ?? 0);
        if (delta !== 0)
            deltas.set(itemId, delta);
    }
    return deltas;
};
const rollbackMovements = async (movements) => {
    const failures = [];
    for (const movement of movements.reverse()) {
        try {
            const result = await Item.updateOne({ _id: movement.itemId }, {
                $inc: {
                    qty: -movement.quantityChange,
                    dispatched: -movement.dispatchedChange,
                },
            });
            if (result.matchedCount !== 1) {
                failures.push(`Item ${movement.itemId} no longer exists`);
            }
        }
        catch (error) {
            failures.push(error instanceof Error ? error.message : `Failed to restore item ${movement.itemId}`);
        }
    }
    if (failures.length > 0) {
        throw new DispatchError(`Stock rollback failed: ${failures.join('; ')}`, 500);
    }
};
const applyStockDeltas = async (deltas) => {
    const applied = [];
    try {
        for (const [itemId, delta] of deltas) {
            const quantityChange = -delta;
            const dispatchedChange = delta;
            const filter = delta > 0
                ? { _id: itemId, qty: { $gte: delta } }
                : { _id: itemId, dispatched: { $gte: -delta } };
            const result = await Item.updateOne(filter, { $inc: { qty: quantityChange, dispatched: dispatchedChange } });
            if (result.matchedCount !== 1) {
                const itemExists = await Item.exists({ _id: itemId });
                if (!itemExists) {
                    throw new DispatchError(`Item '${itemId}' not found`, 404);
                }
                throw new DispatchError(delta > 0
                    ? `Insufficient stock for item '${itemId}'`
                    : `Cannot restore dispatch quantity for item '${itemId}' because its dispatched quantity is too low`, 409);
            }
            applied.push({ itemId, quantityChange, dispatchedChange });
        }
    }
    catch (error) {
        try {
            await rollbackMovements(applied);
        }
        catch (rollbackError) {
            throw rollbackError;
        }
        throw error;
    }
    let rolledBack = false;
    return async () => {
        if (rolledBack)
            return;
        await rollbackMovements(applied);
        rolledBack = true;
    };
};
const errorResponse = (res, error, fallback, defaultStatus) => {
    const status = error instanceof DispatchError ? error.status : defaultStatus;
    const message = error instanceof Error ? error.message : fallback;
    return res.status(status).json({ message });
};
const populateDispatch = (dispatch) => dispatch.populate(['location', 'item', 'accessories.item']);
const synchronizeDispatchStock = async (type) => {
    await ensureDerivedStockRows(type);
    await syncAllDerivedModels();
};
const synchronizationMessage = (action, error) => {
    const reason = error instanceof Error ? error.message : 'Unknown synchronization error';
    return `Dispatch was ${action}, but related stock could not be synchronized: ${reason}`;
};
export const getDispatches = async (_req, res) => {
    try {
        const dispatches = await Dispatch.find()
            .populate('location')
            .populate('item')
            .populate('accessories.item');
        res.json(dispatches);
    }
    catch (error) {
        errorResponse(res, error, 'Failed to fetch dispatches', 500);
    }
};
export const getDispatchById = async (req, res) => {
    try {
        const dispatch = await Dispatch.findById(req.params.id)
            .populate('location')
            .populate('item')
            .populate('accessories.item');
        if (!dispatch) {
            return res.status(404).json({ message: 'Dispatch not found' });
        }
        res.json(dispatch);
    }
    catch (error) {
        errorResponse(res, error, 'Failed to fetch dispatch', 500);
    }
};
export const getDispatchesByLocation = async (req, res) => {
    try {
        const dispatches = await Dispatch.find({ location: req.params.locationId })
            .populate('location')
            .populate('item')
            .populate('accessories.item');
        res.json(dispatches);
    }
    catch (error) {
        errorResponse(res, error, 'Failed to fetch dispatches', 500);
    }
};
export const createDispatch = async (req, res) => {
    let rollbackStock;
    try {
        const { challanNo, invoiceNo, dateOfDelivery, type, description, item, itemId, mcode, quantity, accessories = [], HSNCode, new: newValue, REP, DTRSerialNo, rate, gstno, vehicleDetails, partyName, destination, location, locationId, trwrprintstatus, NEW2, REP2, remarks2, receivingcopystatus, purchaseorderno2, purchaseorderdate2, qty2, } = req.body;
        const targetLocation = locationId ?? location;
        const itemReference = item ?? itemId ?? mcode;
        if (!challanNo || !dateOfDelivery || !type || !description || !targetLocation) {
            return res.status(400).json({
                message: 'challanNo, dateOfDelivery, type, description, and location are required',
            });
        }
        const hasMainItem = itemReference !== undefined;
        if (hasMainItem && quantity === undefined) {
            return res.status(400).json({ message: 'quantity is required when item is provided' });
        }
        if (!hasMainItem && (!Array.isArray(accessories) || accessories.length === 0)) {
            return res.status(400).json({ message: 'Provide a main item or at least one accessory' });
        }
        const optionalInvoiceNo = normalizeInvoiceNo(invoiceNo);
        const dispatchQuantity = quantity === undefined ? undefined : readQuantity(quantity, 'quantity');
        const dispatchedItem = hasMainItem ? await resolveItem(itemReference) : undefined;
        const dispatchAccessories = await resolveAccessories(accessories);
        const dispatch = new Dispatch({
            challanNo,
            ...(optionalInvoiceNo !== undefined ? { invoiceNo: optionalInvoiceNo } : {}),
            dateOfDelivery,
            type,
            description,
            item: dispatchedItem?._id,
            quantity: dispatchQuantity,
            accessories: dispatchAccessories,
            HSNCode,
            new: newValue,
            REP,
            DTRSerialNo,
            rate,
            gstno,
            vehicleDetails,
            partyName,
            destination,
            location: targetLocation,
            trwrprintstatus,
            NEW2,
            REP2,
            remarks2,
            receivingcopystatus,
            purchaseorderno2,
            purchaseorderdate2,
            qty2: qty2 === undefined ? undefined : Number(qty2),
        });
        rollbackStock = await applyStockDeltas(stockDeltas(new Map(), inventoryFor(dispatch.item, dispatch.quantity, dispatch.accessories)));
        await dispatch.save();
        rollbackStock = undefined;
        await populateDispatch(dispatch);
        try {
            await synchronizeDispatchStock(type);
        }
        catch (error) {
            return res.status(500).json({ message: synchronizationMessage('created', error) });
        }
        res.status(201).json(dispatch);
    }
    catch (error) {
        if (rollbackStock) {
            try {
                await rollbackStock();
            }
            catch (rollbackError) {
                return errorResponse(res, rollbackError, 'Failed to restore stock after dispatch error', 500);
            }
        }
        errorResponse(res, error, 'Failed to create dispatch', 400);
    }
};
export const updateDispatch = async (req, res) => {
    let rollbackStock;
    try {
        const dispatch = await Dispatch.findById(req.params.id);
        if (!dispatch) {
            return res.status(404).json({ message: 'Dispatch not found' });
        }
        const body = req.body;
        const { challanNo, invoiceNo, dateOfDelivery, type, description, HSNCode, new: newValue, REP, DTRSerialNo, rate, gstno, vehicleDetails, partyName, destination, location, locationId, trwrprintstatus, NEW2, REP2, remarks2, receivingcopystatus, purchaseorderno2, purchaseorderdate2, qty2, } = body;
        const itemReference = body.item ?? body.itemId ?? body.mcode;
        const hasItemReference = body.item !== undefined || body.itemId !== undefined || body.mcode !== undefined;
        const nextItem = hasItemReference
            ? await resolveItem(itemReference)
            : dispatch.item
                ? await resolveItem(itemIdFrom(dispatch.item))
                : undefined;
        const nextQuantity = body.quantity === undefined
            ? dispatch.quantity
            : readQuantity(body.quantity, 'quantity');
        if ((hasItemReference || nextItem) && nextQuantity === undefined) {
            throw new DispatchError('quantity is required when item is provided', 400);
        }
        if (body.quantity !== undefined) {
            readQuantity(body.quantity, 'quantity');
        }
        const nextAccessories = body.accessories === undefined
            ? dispatch.accessories ?? []
            : await resolveAccessories(body.accessories);
        const before = inventoryFor(dispatch.item, dispatch.quantity, dispatch.accessories);
        const after = inventoryFor(nextItem?._id, nextQuantity, nextAccessories);
        if (challanNo !== undefined)
            dispatch.challanNo = challanNo;
        if (invoiceNo !== undefined)
            dispatch.invoiceNo = normalizeInvoiceNo(invoiceNo);
        if (dateOfDelivery !== undefined)
            dispatch.dateOfDelivery = dateOfDelivery;
        if (type !== undefined)
            dispatch.type = type;
        if (description !== undefined)
            dispatch.description = description;
        if (hasItemReference && nextItem)
            dispatch.item = nextItem._id;
        if (body.quantity !== undefined)
            dispatch.quantity = nextQuantity;
        if (body.accessories !== undefined)
            dispatch.accessories = nextAccessories;
        if (HSNCode !== undefined)
            dispatch.HSNCode = HSNCode;
        if (newValue !== undefined)
            dispatch.new = newValue;
        if (REP !== undefined)
            dispatch.REP = REP;
        if (DTRSerialNo !== undefined)
            dispatch.DTRSerialNo = DTRSerialNo;
        if (rate !== undefined)
            dispatch.rate = Number(rate);
        if (gstno !== undefined)
            dispatch.gstno = gstno;
        if (vehicleDetails !== undefined)
            dispatch.vehicleDetails = vehicleDetails;
        if (partyName !== undefined)
            dispatch.partyName = partyName;
        if (destination !== undefined)
            dispatch.destination = destination;
        if (trwrprintstatus !== undefined)
            dispatch.trwrprintstatus = trwrprintstatus;
        if (NEW2 !== undefined)
            dispatch.NEW2 = NEW2;
        if (REP2 !== undefined)
            dispatch.REP2 = REP2;
        if (remarks2 !== undefined)
            dispatch.remarks2 = remarks2;
        if (receivingcopystatus !== undefined)
            dispatch.receivingcopystatus = receivingcopystatus;
        if (purchaseorderno2 !== undefined)
            dispatch.purchaseorderno2 = purchaseorderno2;
        if (purchaseorderdate2 !== undefined)
            dispatch.purchaseorderdate2 = purchaseorderdate2;
        if (qty2 !== undefined)
            dispatch.qty2 = Number(qty2);
        if (location !== undefined || locationId !== undefined) {
            dispatch.location = (locationId ?? location);
        }
        rollbackStock = await applyStockDeltas(stockDeltas(before, after));
        await dispatch.save();
        rollbackStock = undefined;
        try {
            await synchronizeDispatchStock(dispatch.type);
        }
        catch (error) {
            return res.status(500).json({ message: synchronizationMessage('updated', error) });
        }
        await populateDispatch(dispatch);
        res.json(dispatch);
    }
    catch (error) {
        if (rollbackStock) {
            try {
                await rollbackStock();
            }
            catch (rollbackError) {
                return errorResponse(res, rollbackError, 'Failed to restore stock after dispatch error', 500);
            }
        }
        errorResponse(res, error, 'Failed to update dispatch', 400);
    }
};
export const deleteDispatch = async (req, res) => {
    let rollbackStock;
    try {
        const dispatch = await Dispatch.findById(req.params.id);
        if (!dispatch) {
            return res.status(404).json({ message: 'Dispatch not found' });
        }
        const inventory = inventoryFor(dispatch.item, dispatch.quantity, dispatch.accessories);
        const restoreDeltas = new Map();
        for (const [itemId, quantity] of inventory) {
            restoreDeltas.set(itemId, -quantity);
        }
        rollbackStock = await applyStockDeltas(restoreDeltas);
        const result = await Dispatch.deleteOne({ _id: dispatch._id, __v: dispatch.__v });
        if (result.deletedCount !== 1) {
            throw new DispatchError('Dispatch was modified by another request; reload and try again', 409);
        }
        rollbackStock = undefined;
        try {
            await syncAllDerivedModels();
        }
        catch (error) {
            return res.status(500).json({ message: synchronizationMessage('deleted', error) });
        }
        res.status(204).send();
    }
    catch (error) {
        if (rollbackStock) {
            try {
                await rollbackStock();
            }
            catch (rollbackError) {
                return errorResponse(res, rollbackError, 'Failed to restore stock after dispatch error', 500);
            }
        }
        errorResponse(res, error, 'Failed to delete dispatch', 500);
    }
};
