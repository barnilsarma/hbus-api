# Stock API

Base URLs:
- `/api/stock/<resource>` (primary)
- `/api/<resource>` (same resource routes)

All list/create/update/delete endpoints return JSON. Deletes return `204 No Content`.

## Automatic derived-stock rows

Creating or updating any of these `kva` resources ensures a matching row exists for that exact kva value in `LiveStock`, `RejectionStock`, `DailyProdReportStock`, and `ProductionFlor`:

- `LiveStock`
- `OrderEntry`
- `RejectionStock`
- `RejectionEntry`
- `DailyProdReportStock`
- `DailyProd`
- `PerJobData`
- `StockAdjustmentEntry`
- `ProductionFlor`
- `RepairingData`
- `RepairingDataReturnStock`
- `RepairingDataRepairingStock`

Creating or updating a dispatch also performs this synchronization, using its `type` value as the kva key. Matching existing rows are reused, and missing rows are created. Derived values are recalculated before a successful create or update response is returned.

The generated `LiveStock` row includes the `kva` and default values for derived numeric fields. Creating or updating an `OrderEntry` also sets the corresponding `LiveStock` code field (`CORE` → `codeCore`, `LV CONDUCTOR` → `codeLV`, `HV CONDUCTOR` → `codeHV`). `location` is not inferred. Use `PUT /api/stock/livestocks/:id` to set it; do not POST a duplicate `LiveStock` for that kva.

Every successful create, update, and delete in a stock resource recalculates the affected derived values before returning. The `PATCH /api/stock/order-entries/:id/qty` endpoint also recalculates them. Deleting a source record recalculates totals but does not delete shared derived rows. Submitted values for derived fields are recalculated from their source models.

If related-row creation or recalculation fails after a record has been saved or deleted, the API returns `500`. Check the source and derived resources before retrying the request to avoid duplicate or repeated changes.

## LiveStock

`/api/stock/livestocks`

Fields: `kva` (required, unique), `codeCore`, `codeLV`, `codeHV`, and derived fields `looseCoreOrderedKG`, `lvConductorOrderedKG`, `hvConductorOrderedKG`, `looseCoreStockKG`, `lvConductorStockKG`, `hvConductorStockKG`, `readyToDispatch`, `rtdRepairing`, `defective`, `dispatch`, `location`.

## OrderEntry

`/api/stock/order-entries`

Fields: `material` (`CORE`, `LV CONDUCTOR`, or `HV CONDUCTOR`), `kva`, `code` (required, unique), `description`, `qty`, `qtyinjob`, `location`.

The `material` and `code` on create/update are used to set the corresponding code field on the matching `LiveStock` row.

Patch quantity:

```http
PATCH /api/stock/order-entries/:id/qty
Content-Type: application/json

{ "new_qty": 25 }
```

## Invoice

`/api/stock/invoices`

Fields: `sl` (server assigned), `receiptdate`, `invoiceno`, `invoicedate`, `purchaseno`, `mcode`, `supplier`, `description`, `qty`, `unit`, `invoicerate`, `totalamount`, `billamount`, `POqty`, `POrate`, `received`, `remaining`, `remarks`.

`totalamount`, PO totals, received, and remaining are recalculated from linked invoice/PO records.

## InvoicePO

`/api/stock/invoice-pos`

Fields: `date`, `POnumber`, `supplier`, `icode`, `description`, `qty`, `unit`, `rate`, `total`, `totalamountPO`, `received`, `remaining`, `remarks`.

On `POST` or `PUT`, if no `Invoice` exists with `purchaseno` equal to this `POnumber`, the API creates one with that `purchaseno` and the next server-assigned `sl`. Other invoice fields use their model defaults or remain unset. Additional InvoicePO rows with the same `POnumber` reuse the existing matching Invoice. Deleting an InvoicePO recalculates invoice totals but does not delete an Invoice.

The InvoicePO quantity/rate totals and Invoice totals are recalculated after creates, updates, and deletes in either resource. InvoicePO `received` values are the sum of Invoice quantities with matching `purchaseno`.

## RejectionStock

`/api/stock/rejection-stocks`

Fields: `kva`, `core`, `lvConductor`, `hvConductor`, `oil`. Derived rejection values are recalculated from `RejectionEntry`.

## RejectionEntry

`/api/stock/rejection-entries`

Fields: `timestamp`, `email`, `kva`, `coreRejectionKG`, `lvConductorRejectionKG`, `hvConductorRejectionKG`, `remarks_enter_purchase_no`, `oilRejectionLtr`, `remarks`.

## DailyProdReportStock

`/api/stock/daily-prod-report-stocks`

Fields: `kva`, `tankPaintDone`, `coreAssembly`, `lvCoil`, `hvCoil`, `coilAssembly`, `boxup`, `testingDone`, `tankOnlyFabrication`. Values are aggregated from `DailyProd`.

## DailyProd

`/api/stock/daily-prods`

Fields: `timestamp`, `operator`, `kva`, `tank`, `coreAssemblyDone`, `lvCoilWinding`, `hvCoilWinding`, `coilAssembly`, `boxupDone`, `testingDone`, `email`, `remarks`, `date`, `paint`, `coreJobNo`, `lvJobNo`, `hvJobNo`, `coilJobNo`, `boxupJobNo`.

## PerJobData

`/api/stock/per-job-data`

Fields: `kva`, `coreCode`, `lvConductorCode`, `hvConductorCode`, `corePerJobKG`, `lvConductorPerJobKG`, `hvConductorPerJobKG`, `oilConsumptionPerJob`, `radiatorCode`, `radiatorPerJob`, `lvConductorSize`, `hvConductorSize`, `widthWithRadiator`, `length`, `height`, `weightKG`, `blankTankWeight`, `yellow`, `manualIdea`.

## StockAdjustmentEntry

`/api/stock/stock-adjustment-entries`

Fields: `email`, `kva`, `core`, `ltConductor`, `htConductor`, `remarks`.

## ProductionFlor

`/api/stock/production-flor`

Fields: `kva`, `tank`, `coreAssemblyStock`, `lvCoilStock`, `hvCoilStock`, `coilAssembly`, `boxup`, `rtd`, `tankOnlyFabrication`. Derived fields are recalculated from `DailyProdReportStock`.

## RepairingData

`/api/stock/repairing-data`

Fields: `timestamp`, `email`, `kva`, `totalRepairing`, `workDetailsWithDTRSNo`, `operator`, `lvCoilChanged`, `hvCoilChanged`, `newOilUsing`, `remarks`.

## RepairingDataReturnStock

`/api/stock/repairing-data-return-stocks`

Fields: `kva`, `stock`.

## RepairingDataRepairingStock

`/api/stock/repairing-data-repairing-stocks`

Fields: `kva`, `stock`, `lvCoil`, `hvCoil`, `oil`.

## Dispatch additions

The existing `/api/dispatches` create/update payload now accepts these optional fields:

```json
{
  "trwrprintstatus": "string",
  "NEW2": "string",
  "REP2": "string",
  "remarks2": "string",
  "receivingcopystatus": "string",
  "purchaseorderno2": "string",
  "purchaseorderdate2": "2026-11-18",
  "qty2": 10
}
```

## Standard CRUD

For each resource:

```http
GET    /api/stock/<resource>
POST   /api/stock/<resource>
GET    /api/stock/<resource>/:id
PUT    /api/stock/<resource>/:id
DELETE /api/stock/<resource>/:id
```
