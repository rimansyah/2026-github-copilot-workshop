import { describe, test, expect, jest } from '@jest/globals';
import {
  createGoodsReceipt,
  listGoodsReceipts,
  postGoodsReceipt,
} from '../../src/services/goods-receipt-service.js';

function validPayload(overrides = {}) {
  return {
    poId: 'po-1',
    receiptDate: '2026-06-03',
    notes: 'Receipt notes',
    lines: [
      {
        poLineId: 'po-line-1',
        qtyReceived: 2,
        actualSiteCode: 'JKT-PLANT',
      },
    ],
    ...overrides,
  };
}

function mockClient(queryResponses) {
  return {
    query: jest.fn((sql, params) => queryResponses(sql, params)),
    release: jest.fn(),
  };
}

function mockDb(client, queryFn) {
  return {
    pool: { connect: jest.fn(() => Promise.resolve(client)) },
    query: jest.fn(queryFn || (() => ({ rows: [], rowCount: 0 }))),
  };
}

describe('createGoodsReceipt validation', () => {
  test('rejects when poId is missing', async () => {
    const db = mockDb(null);

    await expect(createGoodsReceipt(db, { lines: [] })).rejects.toMatchObject({
      message: 'poId is required',
      statusCode: 422,
    });
  });

  test('rejects over-receipt on create', async () => {
    const client = mockClient((sql) => {
      if (sql === 'BEGIN' || sql === 'ROLLBACK') {
        return { rows: [], rowCount: 0 };
      }

      if (sql.includes('FROM purchase_orders')) {
        return { rows: [{ id: 'po-1', status: 'SUBMITTED' }], rowCount: 1 };
      }

      if (sql.includes('FROM po_lines')) {
        return {
          rows: [{ id: 'po-line-1', po_id: 'po-1', qty_ordered: 5, qty_received: 4 }],
          rowCount: 1,
        };
      }

      return { rows: [], rowCount: 0 };
    });

    const db = mockDb(client);

    await expect(
      createGoodsReceipt(db, validPayload({ lines: [{ poLineId: 'po-line-1', qtyReceived: 2, actualSiteCode: 'JKT-PLANT' }] }))
    ).rejects.toMatchObject({
      message: 'lines[0]: received qty 2 exceeds open qty 1',
      statusCode: 422,
    });

    expect(client.query).toHaveBeenCalledWith('ROLLBACK');
    expect(client.release).toHaveBeenCalled();
  });
});

describe('listGoodsReceipts', () => {
  test('maps list payload', async () => {
    const db = {
      query: jest.fn(() => ({
        rows: [
          {
            id: 'gr-1',
            gr_number: 'GR-2026-0001',
            status: 'DRAFT',
            receipt_date: '2026-06-03',
            notes: 'x',
            po_id: 'po-1',
            po_number: 'PO-2026-0001',
            vendor_name: 'PT Supplier Jaya',
            created_at: '2026-06-03',
            updated_at: '2026-06-03',
          },
        ],
        rowCount: 1,
      })),
    };

    const result = await listGoodsReceipts(db);
    expect(result).toHaveLength(1);
    expect(result[0].grNumber).toBe('GR-2026-0001');
    expect(result[0].poNumber).toBe('PO-2026-0001');
  });
});

describe('postGoodsReceipt', () => {
  test('rejects invalid transition when not DRAFT', async () => {
    const client = mockClient((sql) => {
      if (sql === 'BEGIN' || sql === 'ROLLBACK') {
        return { rows: [], rowCount: 0 };
      }

      if (sql.includes('FROM goods_receipts') && sql.includes('FOR UPDATE')) {
        return { rows: [{ id: 'gr-1', status: 'POSTED' }], rowCount: 1 };
      }

      return { rows: [], rowCount: 0 };
    });

    const db = mockDb(client);

    await expect(postGoodsReceipt(db, 'gr-1')).rejects.toMatchObject({
      message: 'Only DRAFT goods receipt can be posted',
      statusCode: 422,
    });

    expect(client.query).toHaveBeenCalledWith('ROLLBACK');
  });

  test('posts draft GR successfully', async () => {
    const client = mockClient((sql) => {
      if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') {
        return { rows: [], rowCount: 0 };
      }

      if (sql.includes('FROM goods_receipts') && sql.includes('FOR UPDATE')) {
        return { rows: [{ id: 'gr-1', status: 'DRAFT' }], rowCount: 1 };
      }

      if (sql.includes('FROM gr_lines')) {
        return {
          rows: [{ po_line_id: 'po-line-1', qty_received: 2 }],
          rowCount: 1,
        };
      }

      if (sql.includes('FROM po_lines') && sql.includes('FOR UPDATE')) {
        return {
          rows: [{ id: 'po-line-1', qty_ordered: 10, qty_received: 4 }],
          rowCount: 1,
        };
      }

      if (sql.includes('FROM pr_line_allocations')) {
        return {
          rows: [{ pr_line_id: 'pr-line-1', allocated_qty: 10 }],
          rowCount: 1,
        };
      }

      if (sql.startsWith('UPDATE')) {
        return { rows: [], rowCount: 1 };
      }

      return { rows: [], rowCount: 0 };
    });

    const db = mockDb(client, (sql) => {
      if (sql.includes('FROM goods_receipts gr') && sql.includes('WHERE gr.id')) {
        return {
          rows: [{
            id: 'gr-1',
            gr_number: 'GR-2026-0001',
            status: 'POSTED',
            receipt_date: '2026-06-03',
            notes: 'Receipt notes',
            po_id: 'po-1',
            po_number: 'PO-2026-0001',
            vendor_name: 'PT Supplier Jaya',
            created_at: '2026-06-03',
            updated_at: '2026-06-03',
          }],
          rowCount: 1,
        };
      }

      if (sql.includes('FROM gr_lines gl')) {
        return {
          rows: [{
            gr_line_id: 'gl-1',
            gr_line_no: 1,
            po_line_id: 'po-line-1',
            gr_qty_received: 2,
            actual_site_code: 'JKT-PLANT',
            item_code: 'BRG-6205',
            item_name: 'Bearing 6205',
            qty_ordered: 10,
            po_qty_received: 6,
            uom: 'PCS',
            unit_price: 83000,
            site_code: 'JKT-PLANT',
            required_date: null,
          }],
          rowCount: 1,
        };
      }

      return { rows: [], rowCount: 0 };
    });

    const result = await postGoodsReceipt(db, 'gr-1');

    expect(result).toBeDefined();
    expect(result.status).toBe('POSTED');
    expect(result.grNumber).toBe('GR-2026-0001');
    expect(client.query).toHaveBeenCalledWith('COMMIT');
  });
});
