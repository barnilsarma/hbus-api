import { Request, Response } from 'express';
import { Model, Types } from 'mongoose';

type ControllerHooks = {
  afterCreate?: (record: Record<string, unknown>) => Promise<void>;
  afterUpdate?: (record: Record<string, unknown>) => Promise<void>;
  afterRemove?: (record: Record<string, unknown>) => Promise<void>;
};

export const createGenericController = (
  ModelClass: Model<any>,
  name: string,
  hooks: ControllerHooks = {}
) => {
  const getError = (error: unknown) => error instanceof Error ? error.message : `Failed to process ${name}`;
  const getAll = async (_req: Request, res: Response) => {
    try { res.json(await ModelClass.find()); }
    catch (error: unknown) { res.status(500).json({ message: getError(error) }); }
  };
  const getById = async (req: Request, res: Response) => {
    try {
      const id = req.params.id;
      if (typeof id !== 'string' || !Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid ID' });
      const record = await ModelClass.findById(id);
      if (!record) return res.status(404).json({ message: `${name} not found` });
      res.json(record);
    } catch (error: unknown) { res.status(500).json({ message: getError(error) }); }
  };
  const create = async (req: Request, res: Response) => {
    let record;
    try {
      record = await ModelClass.create(req.body);
    } catch (error: unknown) {
      return res.status(400).json({ message: getError(error) });
    }

    try {
      await hooks.afterCreate?.(record);
    } catch (error: unknown) {
      return res.status(500).json({
        message: `${name} was created, but related records could not be synchronized: ${getError(error)}`,
      });
    }

    res.status(201).json(record);
  };
  const update = async (req: Request, res: Response) => {
    let record;
    try {
      const id = req.params.id;
      if (typeof id !== 'string' || !Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid ID' });
      record = await ModelClass.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
    } catch (error: unknown) {
      return res.status(400).json({ message: getError(error) });
    }
    if (!record) return res.status(404).json({ message: `${name} not found` });

    try {
      await hooks.afterUpdate?.(record);
    } catch (error: unknown) {
      return res.status(500).json({
        message: `${name} was updated, but related records could not be synchronized: ${getError(error)}`,
      });
    }

    res.json(record);
  };
  const remove = async (req: Request, res: Response) => {
    let record;
    try {
      const id = req.params.id;
      if (typeof id !== 'string' || !Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid ID' });
      record = await ModelClass.findByIdAndDelete(id);
    } catch (error: unknown) {
      return res.status(500).json({ message: getError(error) });
    }
    if (!record) return res.status(404).json({ message: `${name} not found` });

    try {
      await hooks.afterRemove?.(record);
    } catch (error: unknown) {
      return res.status(500).json({
        message: `${name} was deleted, but related records could not be synchronized: ${getError(error)}`,
      });
    }

    res.status(204).send();
  };
  return { getAll, getById, create, update, remove };
};
