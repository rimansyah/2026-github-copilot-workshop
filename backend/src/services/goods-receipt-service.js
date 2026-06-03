import { v4 as uuidv4 } from 'uuid';

function mapHeader(row) {
  return {
    id: row.id,
    grNumber: row.gr_number,
    status: row.status,
    receiptDate: row.receipt_date,
    notes: row.notes,
    poId: row.po_id,
    poNumber: row.po_number,
    vendorName: row.vendor_name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapLine(row) {
  return {
    id: row.gr_line_id,
    lineNo: row.gr_line_no,
    poLineId: row.po_line_id,
    itemCode: row.item_code,
    itemName: row.item_name,
    qtyOrdered: Number(row.qty_ordered),
    qtyReceivedToDate: Number(row.po_qty_received),
    qtyOpenForGr: Number(row.qty_ordered) - Number(row.po_qty_received),
    qtyReceived: Number(row.gr_qty_received),
    uom: row.uom,
    unitPrice: Number(row.unit_price),
    siteCode: row.site_code,
    requiredDate: row.required_date,
    actualSiteCode: row.actual_site_code,
  };
}

function createGrNumber(count) {
  const next = String(Number(count) + 1).padStart(4, '0');
  return `GR-2026-${next}`;
}

function validateCreatePayload(payload) {
  if (!payload || typeof payload !== 'object') {
    return 'Body is required';
  }

  if (!payload.poId) {
    return 'poId is required';
  }

  if (!Array.isArray(payload.lines) || payload.lines.length === 0) {
    return 'lines must contain at least one item';
  }

  for (let i = 0; i < payload.lines.length; i += 1) {
    const line = payload.lines[i];
    if (!line.poLineId) {
      return `lines[${i}].poLineId is required`;
    }

    if (!line.actualSiteCode || typeof line.actualSiteCode !== 'string' || !line.actualSiteCode.trim()) {
      return `lines[${i}].actualSiteCode is required`;
    }

    if (!Number(line.qtyReceived) || Number(line.qtyReceived) <= 0) {
      return `lines[${i}].qtyReceived must be greater than 0`;
    }
  }

  return null;
}

function buildValidationError(message) {
  const error = new Error(message);
  error.statusCode = 422;
  return error;
}

export async function listGoodsReceipts(db) {
  const { rows } = await db.query(
    `SELECT gr.id, gr.gr_number, gr.status, gr.receipt_date, gr.created_at, gr.updated_at,
            po.id AS po_id, po.po_number, po.vendor_name
     FROM goods_receipts gr
     JOIN purchase_orders po ON po.id = gr.po_id
     ORDER BY gr.created_at DESC`
  );

  return rows.map(mapHeader);
}

export async function getGoodsReceiptById(db, id) {
  const headerResult = await db.query(
    `SELECT gr.*, po.po_number, po.vendor_name
     FROM goods_receipts gr
     JOIN purchase_orders po ON po.id = gr.po_id
     WHERE gr.id = $1`,
    [id]
  );

  if (headerResult.rowCount === 0) {
    return null;
  }

  const linesResult = await db.query(
    `SELECT gl.id AS gr_line_id,
            gl.line_no AS gr_line_no,
            gl.po_line_id,
            gl.qty_received AS gr_qty_received,
            gl.actual_site_code,
            pl.item_code,
            pl.item_name,
            pl.qty_ordered,
            pl.qty_received AS po_qty_received,
            pl.uom,
            pl.unit_price,
            pl.site_code,
            pl.required_date
     FROM gr_lines gl
     JOIN po_lines pl ON pl.id = gl.po_line_id
     WHERE gl.gr_id = $1
     ORDER BY gl.line_no ASC`,
    [id]
  );

  return {
    ...mapHeader(headerResult.rows[0]),
    lines: linesResult.rows.map(mapLine),
  };
}

async function validatePoAndLines(client, payload) {
  const poResult = await client.query(
    `SELECT id, status FROM purchase_orders WHERE id = $1`,
    [payload.poId]
  );

  if (poResult.rowCount === 0) {
    throw buildValidationError('Purchase order not found');
  }

  if (poResult.rows[0].status !== 'SUBMITTED') {
    throw buildValidationError('Only SUBMITTED purchase order can be received');
  }

  const poLineIds = payload.lines.map((line) => line.poLineId);
  const poLinesResult = await client.query(
    `SELECT id, po_id, qty_ordered, qty_received
     FROM po_lines
     WHERE id = ANY($1::text[])`,
    [poLineIds]
  );

  const poLinesMap = new Map(poLinesResult.rows.map((row) => [row.id, row]));

  for (let i = 0; i < payload.lines.length; i += 1) {
    const line = payload.lines[i];
    const poLine = poLinesMap.get(line.poLineId);

    if (!poLine) {
      throw buildValidationError(`lines[${i}]: PO line not found`);
    }

    if (poLine.po_id !== payload.poId) {
      throw buildValidationError(`lines[${i}]: PO line does not belong to selected purchase order`);
    }

    const openQty = Number(poLine.qty_ordered) - Number(poLine.qty_received);
    if (Number(line.qtyReceived) > openQty) {
      throw buildValidationError(
        `lines[${i}]: received qty ${line.qtyReceived} exceeds open qty ${openQty}`
      );
    }
  }
}

export async function createGoodsReceipt(db, payload) {
  const validationError = validateCreatePayload(payload);
  if (validationError) {
    throw buildValidationError(validationError);
  }

  const client = await db.pool.connect();
  const grId = uuidv4();

  try {
    await client.query('BEGIN');

    await validatePoAndLines(client, payload);

    const countResult = await client.query(`SELECT COUNT(*)::int AS total FROM goods_receipts`);
    const grNumber = createGrNumber(countResult.rows[0].total);

    await client.query(
      `INSERT INTO goods_receipts (id, gr_number, po_id, status, receipt_date, notes)
       VALUES ($1, $2, $3, 'DRAFT', $4, $5)`,
      [grId, grNumber, payload.poId, payload.receiptDate || null, payload.notes || null]
    );

    for (let index = 0; index < payload.lines.length; index += 1) {
      const line = payload.lines[index];
      await client.query(
        `INSERT INTO gr_lines (id, gr_id, po_line_id, line_no, qty_received, actual_site_code)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          uuidv4(),
          grId,
          line.poLineId,
          index + 1,
          Number(line.qtyReceived),
          line.actualSiteCode.trim(),
        ]
      );
    }

    await client.query('COMMIT');
    return getGoodsReceiptById(db, grId);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function postGoodsReceipt(db, id) {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const headerResult = await client.query(
      `SELECT id, status
       FROM goods_receipts
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );

    if (headerResult.rowCount === 0) {
      await client.query('ROLLBACK');
      return null;
    }

    if (headerResult.rows[0].status !== 'DRAFT') {
      throw buildValidationError('Only DRAFT goods receipt can be posted');
    }

    const grLinesResult = await client.query(
      `SELECT po_line_id, qty_received
       FROM gr_lines
       WHERE gr_id = $1
       ORDER BY line_no ASC`,
      [id]
    );

    if (grLinesResult.rowCount === 0) {
      throw buildValidationError('Goods receipt must contain at least one line');
    }

    const poLineIds = grLinesResult.rows.map((line) => line.po_line_id);
    const poLinesResult = await client.query(
      `SELECT id, qty_ordered, qty_received
       FROM po_lines
       WHERE id = ANY($1::text[])
       FOR UPDATE`,
      [poLineIds]
    );

    const poLinesMap = new Map(poLinesResult.rows.map((row) => [row.id, row]));
    const poLineReceivedDeltaMap = new Map();

    for (let i = 0; i < grLinesResult.rows.length; i += 1) {
      const line = grLinesResult.rows[i];
      const poLine = poLinesMap.get(line.po_line_id);
      if (!poLine) {
        throw buildValidationError(`lines[${i}]: PO line not found`);
      }

      const openQty = Number(poLine.qty_ordered) - Number(poLine.qty_received);
      const qtyReceived = Number(line.qty_received);
      if (qtyReceived > openQty) {
        throw buildValidationError(
          `lines[${i}]: received qty ${qtyReceived} exceeds open qty ${openQty}`
        );
      }

      poLineReceivedDeltaMap.set(line.po_line_id, qtyReceived);
    }

    const allocationResult = await client.query(
      `SELECT po_line_id, pr_line_id, allocated_qty
       FROM pr_line_allocations
       WHERE po_line_id = ANY($1::text[])`,
      [poLineIds]
    );

    const allocationByPoLine = allocationResult.rows.reduce((acc, row) => {
      if (!acc[row.po_line_id]) {
        acc[row.po_line_id] = [];
      }
      acc[row.po_line_id].push(row);
      return acc;
    }, {});

    const prLineReceivedDeltaMap = new Map();

    for (const [poLineId, qtyReceived] of poLineReceivedDeltaMap.entries()) {
      await client.query(
        `UPDATE po_lines
         SET qty_received = qty_received + $1,
             updated_at = NOW()
         WHERE id = $2`,
        [qtyReceived, poLineId]
      );

      const allocations = allocationByPoLine[poLineId] || [];
      if (allocations.length === 0) {
        continue;
      }

      const totalAllocated = allocations.reduce((sum, row) => sum + Number(row.allocated_qty), 0);
      for (const allocation of allocations) {
        const ratio = Number(allocation.allocated_qty) / totalAllocated;
        const delta = qtyReceived * ratio;
        const previousDelta = prLineReceivedDeltaMap.get(allocation.pr_line_id) || 0;
        prLineReceivedDeltaMap.set(allocation.pr_line_id, previousDelta + delta);
      }
    }

    for (const [prLineId, delta] of prLineReceivedDeltaMap.entries()) {
      await client.query(
        `UPDATE pr_lines
         SET qty_received = qty_received + $1,
             updated_at = NOW()
         WHERE id = $2`,
        [delta, prLineId]
      );
    }

    await client.query(
      `UPDATE goods_receipts
       SET status = 'POSTED',
           updated_at = NOW()
       WHERE id = $1`,
      [id]
    );

    await client.query('COMMIT');
    return getGoodsReceiptById(db, id);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
