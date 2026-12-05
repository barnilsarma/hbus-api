import { Request, Response } from 'express';
import { createGenericController } from './genericStockController';
import { LiveStock } from '../../models/LiveStock';
import { OrderEntry } from '../../models/OrderEntry';
import { Invoice } from '../../models/Invoice';
import { InvoicePO } from '../../models/InvoicePO';
import { RejectionStock } from '../../models/RejectionStock';
import { RejectionEntry } from '../../models/RejectionEntry';
import { DailyProdReportStock } from '../../models/DailyProdReportStock';
import { DailyProd } from '../../models/DailyProd';
import { PerJobData } from '../../models/PerJobData';
import { StockAdjustmentEntry } from '../../models/StockAdjustmentEntry';
import { ProductionFlor } from '../../models/ProductionFlor';
import { RepairingData } from '../../models/RepairingData';
import { RepairingDataReturnStock } from '../../models/RepairingDataReturnStock';
import { RepairingDataRepairingStock } from '../../models/RepairingDataRepairingStock';
import { ensureDerivedStockRows, syncAllDerivedModels } from './stockCalculations';
import { Types } from 'mongoose';

const numberFrom = (value: unknown) => typeof value === 'number' ? value : 0;
const synchronizeDerivedModels = async () => syncAllDerivedModels();
const synchronizeKvaRecord = async (record: Record<string, unknown>) => {
  if (typeof record.kva !== 'string') throw new Error('kva is required');
  await ensureDerivedStockRows(record.kva);
  await syncAllDerivedModels();
};
const createKvaController = (ModelClass: Parameters<typeof createGenericController>[0], name: string) =>
  createGenericController(ModelClass, name, {
    afterCreate: synchronizeKvaRecord,
    afterUpdate: synchronizeKvaRecord,
    afterRemove: synchronizeDerivedModels,
  });
const linkOrderEntryToLiveStock = async (record: { kva: unknown; material: unknown; code: unknown }) => {
  if (typeof record.kva !== 'string' || typeof record.code !== 'string') {
    throw new Error('OrderEntry kva and code are required');
  }

  const codeField = record.material === 'CORE'
    ? 'codeCore'
    : record.material === 'LV CONDUCTOR'
      ? 'codeLV'
      : record.material === 'HV CONDUCTOR'
        ? 'codeHV'
        : undefined;
  if (!codeField) throw new Error('OrderEntry material is invalid');

  await ensureDerivedStockRows(record.kva);
  await LiveStock.updateOne({ kva: record.kva }, { $set: { [codeField]: record.code } });
};
const synchronizeOrderEntry = async (record: Record<string, unknown>) => {
  await linkOrderEntryToLiveStock({
    kva: record.kva,
    material: record.material,
    code: record.code,
  });
  await syncAllDerivedModels();
};
const synchronizeInvoice = async (record: Record<string, unknown>) => {
  if (typeof record.mcode === 'string') {
    const orderEntry = await OrderEntry.findOne({ code: record.mcode }).select('kva material code');
    if (orderEntry) await linkOrderEntryToLiveStock(orderEntry);
  }
  await syncAllDerivedModels();
};
const synchronizeInvoicePO = async (record: Record<string, unknown>) => {
  if (typeof record.POnumber !== 'string') throw new Error('POnumber is required');

  const existingInvoice = await Invoice.findOne({ purchaseno: record.POnumber });
  if (!existingInvoice) {
    const highest = await Invoice.findOne().sort({ sl: -1 }).select('sl');
    await Invoice.create({
      sl: numberFrom(highest?.sl) + 1,
      purchaseno: record.POnumber,
    });
  }

  await syncAllDerivedModels();
};

const live = createKvaController(LiveStock, 'LiveStock');
const order = createGenericController(OrderEntry, 'OrderEntry', {
  afterCreate: synchronizeOrderEntry,
  afterUpdate: synchronizeOrderEntry,
  afterRemove: synchronizeDerivedModels,
});
const invoice = createGenericController(Invoice, 'Invoice', {
  afterCreate: synchronizeInvoice,
  afterUpdate: synchronizeInvoice,
  afterRemove: synchronizeDerivedModels,
});
const invoicePO = createGenericController(InvoicePO, 'InvoicePO', {
  afterCreate: synchronizeInvoicePO,
  afterUpdate: synchronizeInvoicePO,
  afterRemove: synchronizeDerivedModels,
});
const rejectionStock = createKvaController(RejectionStock, 'RejectionStock');
const rejectionEntry = createKvaController(RejectionEntry, 'RejectionEntry');
const dailyReport = createKvaController(DailyProdReportStock, 'DailyProdReportStock');
const dailyProd = createKvaController(DailyProd, 'DailyProd');
const perJob = createKvaController(PerJobData, 'PerJobData');
const stockAdjustment = createKvaController(StockAdjustmentEntry, 'StockAdjustmentEntry');
const production = createKvaController(ProductionFlor, 'ProductionFlor');
const repairing = createKvaController(RepairingData, 'RepairingData');
const returnStock = createKvaController(RepairingDataReturnStock, 'RepairingDataReturnStock');
const repairingStock = createKvaController(RepairingDataRepairingStock, 'RepairingDataRepairingStock');

export const getLiveStocks = async (req: Request, res: Response) => { await syncAllDerivedModels(); return live.getAll(req, res); };
export const getLiveStockById = async (req: Request, res: Response) => { await syncAllDerivedModels(); return live.getById(req, res); };
export const createLiveStock = live.create;
export const updateLiveStock = live.update;
export const deleteLiveStock = live.remove;

export const getOrderEntries = order.getAll;
export const getOrderEntryById = order.getById;
export const createOrderEntry = order.create;
export const updateOrderEntry = order.update;
export const deleteOrderEntry = order.remove;
export const addOrderEntryQty = async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    if (typeof id !== 'string' || !Types.ObjectId.isValid(id)) return res.status(400).json({ message: 'Invalid ID' });
    if (req.body.new_qty === undefined) return res.status(400).json({ message: 'new_qty is required' });
    const record = await OrderEntry.findByIdAndUpdate(
      id,
      { $inc: { qty: Number(req.body.new_qty) } },
      { new: true, runValidators: true }
    );
    if (!record) return res.status(404).json({ message: 'OrderEntry not found' });
    try {
      await linkOrderEntryToLiveStock(record);
      await syncAllDerivedModels();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown synchronization error';
      return res.status(500).json({ message: `OrderEntry quantity was updated, but derived stock could not be synchronized: ${message}` });
    }
    res.json(record);
  } catch (error: unknown) {
    res.status(400).json({ message: error instanceof Error ? error.message : 'Failed to update quantity' });
  }
};

export const getInvoices = async (req: Request, res: Response) => { await syncAllDerivedModels(); return invoice.getAll(req, res); };
export const getInvoiceById = async (req: Request, res: Response) => { await syncAllDerivedModels(); return invoice.getById(req, res); };
export const createInvoice = async (req: Request, res: Response) => {
  const highest = await Invoice.findOne().sort({ sl: -1 }).select('sl');
  req.body.sl = numberFrom(highest?.sl) + 1;
  await invoice.create(req, res);
};
export const updateInvoice = invoice.update;
export const deleteInvoice = invoice.remove;

export const getInvoicePOs = async (req: Request, res: Response) => { await syncAllDerivedModels(); return invoicePO.getAll(req, res); };
export const getInvoicePOById = async (req: Request, res: Response) => { await syncAllDerivedModels(); return invoicePO.getById(req, res); };
export const createInvoicePO = invoicePO.create;
export const updateInvoicePO = invoicePO.update;
export const deleteInvoicePO = invoicePO.remove;

export const getRejectionStocks = async (req: Request, res: Response) => { await syncAllDerivedModels(); return rejectionStock.getAll(req, res); };
export const getRejectionStockById = async (req: Request, res: Response) => { await syncAllDerivedModels(); return rejectionStock.getById(req, res); };
export const createRejectionStock = rejectionStock.create;
export const updateRejectionStock = rejectionStock.update;
export const deleteRejectionStock = rejectionStock.remove;

export const getRejectionEntries = rejectionEntry.getAll;
export const getRejectionEntryById = rejectionEntry.getById;
export const createRejectionEntry = rejectionEntry.create;
export const updateRejectionEntry = rejectionEntry.update;
export const deleteRejectionEntry = rejectionEntry.remove;

export const getDailyProdReportStocks = async (req: Request, res: Response) => { await syncAllDerivedModels(); return dailyReport.getAll(req, res); };
export const getDailyProdReportStockById = async (req: Request, res: Response) => { await syncAllDerivedModels(); return dailyReport.getById(req, res); };
export const createDailyProdReportStock = dailyReport.create;
export const updateDailyProdReportStock = dailyReport.update;
export const deleteDailyProdReportStock = dailyReport.remove;
export const getDailyProds = dailyProd.getAll;
export const getDailyProdById = dailyProd.getById;
export const createDailyProd = dailyProd.create;
export const updateDailyProd = dailyProd.update;
export const deleteDailyProd = dailyProd.remove;

export const getPerJobData = perJob.getAll;
export const getPerJobDataById = perJob.getById;
export const createPerJobData = perJob.create;
export const updatePerJobData = perJob.update;
export const deletePerJobData = perJob.remove;
export const getStockAdjustmentEntries = stockAdjustment.getAll;
export const getStockAdjustmentEntryById = stockAdjustment.getById;
export const createStockAdjustmentEntry = stockAdjustment.create;
export const updateStockAdjustmentEntry = stockAdjustment.update;
export const deleteStockAdjustmentEntry = stockAdjustment.remove;

export const getProductionFlor = async (req: Request, res: Response) => { await syncAllDerivedModels(); return production.getAll(req, res); };
export const getProductionFlorById = async (req: Request, res: Response) => { await syncAllDerivedModels(); return production.getById(req, res); };
export const createProductionFlor = production.create;
export const updateProductionFlor = production.update;
export const deleteProductionFlor = production.remove;

export const getRepairingData = repairing.getAll;
export const getRepairingDataById = repairing.getById;
export const createRepairingData = repairing.create;
export const updateRepairingData = repairing.update;
export const deleteRepairingData = repairing.remove;
export const getRepairingDataReturnStocks = returnStock.getAll;
export const getRepairingDataReturnStockById = returnStock.getById;
export const createRepairingDataReturnStock = returnStock.create;
export const updateRepairingDataReturnStock = returnStock.update;
export const deleteRepairingDataReturnStock = returnStock.remove;
export const getRepairingDataRepairingStocks = repairingStock.getAll;
export const getRepairingDataRepairingStockById = repairingStock.getById;
export const createRepairingDataRepairingStock = repairingStock.create;
export const updateRepairingDataRepairingStock = repairingStock.update;
export const deleteRepairingDataRepairingStock = repairingStock.remove;
