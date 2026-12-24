import { Types } from 'mongoose';
export const createGenericController = (ModelClass, name, hooks = {}) => {
    const getError = (error) => error instanceof Error ? error.message : `Failed to process ${name}`;
    const getAll = async (_req, res) => {
        try {
            res.json(await ModelClass.find());
        }
        catch (error) {
            res.status(500).json({ message: getError(error) });
        }
    };
    const getById = async (req, res) => {
        try {
            const id = req.params.id;
            if (typeof id !== 'string' || !Types.ObjectId.isValid(id))
                return res.status(400).json({ message: 'Invalid ID' });
            const record = await ModelClass.findById(id);
            if (!record)
                return res.status(404).json({ message: `${name} not found` });
            res.json(record);
        }
        catch (error) {
            res.status(500).json({ message: getError(error) });
        }
    };
    const create = async (req, res) => {
        let record;
        try {
            record = await ModelClass.create(req.body);
        }
        catch (error) {
            return res.status(400).json({ message: getError(error) });
        }
        try {
            await hooks.afterCreate?.(record);
        }
        catch (error) {
            return res.status(500).json({
                message: `${name} was created, but related records could not be synchronized: ${getError(error)}`,
            });
        }
        res.status(201).json(record);
    };
    const update = async (req, res) => {
        let record;
        try {
            const id = req.params.id;
            if (typeof id !== 'string' || !Types.ObjectId.isValid(id))
                return res.status(400).json({ message: 'Invalid ID' });
            record = await ModelClass.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
        }
        catch (error) {
            return res.status(400).json({ message: getError(error) });
        }
        if (!record)
            return res.status(404).json({ message: `${name} not found` });
        try {
            await hooks.afterUpdate?.(record);
        }
        catch (error) {
            return res.status(500).json({
                message: `${name} was updated, but related records could not be synchronized: ${getError(error)}`,
            });
        }
        res.json(record);
    };
    const remove = async (req, res) => {
        let record;
        try {
            const id = req.params.id;
            if (typeof id !== 'string' || !Types.ObjectId.isValid(id))
                return res.status(400).json({ message: 'Invalid ID' });
            record = await ModelClass.findByIdAndDelete(id);
        }
        catch (error) {
            return res.status(500).json({ message: getError(error) });
        }
        if (!record)
            return res.status(404).json({ message: `${name} not found` });
        try {
            await hooks.afterRemove?.(record);
        }
        catch (error) {
            return res.status(500).json({
                message: `${name} was deleted, but related records could not be synchronized: ${getError(error)}`,
            });
        }
        res.status(204).send();
    };
    return { getAll, getById, create, update, remove };
};
