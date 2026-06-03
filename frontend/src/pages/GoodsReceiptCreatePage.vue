<template>
  <section>
    <div class="page-header">
      <div class="page-header-left">
        <RouterLink to="/goods-receipts" class="back-btn" title="Back to list">&#8592;</RouterLink>
        <div>
          <h2>Create Goods Receipt</h2>
          <p class="muted">Receive submitted PO open lines and record actual receipt quantities</p>
        </div>
      </div>
    </div>

    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

    <form @submit.prevent="handleCreateDraft">
      <div class="card-panel">
        <p class="form-section-title">GR Header</p>
        <div class="form-row">
          <div class="form-group">
            <label>Purchase Order</label>
            <select v-model="form.poId" @change="handlePoChange">
              <option value="">Select submitted PO...</option>
              <option v-for="po in submittedPurchaseOrders" :key="po.id" :value="po.id">
                {{ po.poNumber }} - {{ po.vendorName }}
              </option>
            </select>
          </div>
          <div class="form-group">
            <label>Receipt Date</label>
            <input v-model="form.receiptDate" type="date" />
          </div>
          <div class="form-group full">
            <label>Notes</label>
            <textarea v-model="form.notes" rows="3" placeholder="Type..." />
          </div>
        </div>
      </div>

      <div class="card-panel">
        <div class="card-panel-header">
          <p class="form-section-title" style="margin:0">PO Open Lines</p>
          <button type="button" class="btn btn-outline" @click="loadOpenLines" :disabled="!form.poId || isLoadingLines">
            {{ isLoadingLines ? 'Loading...' : 'Refresh Open Lines' }}
          </button>
        </div>

        <div v-if="!form.poId" class="empty-state">
          <p class="muted">Select a submitted purchase order first.</p>
        </div>
        <div v-else-if="lines.length === 0" class="empty-state">
          <p class="muted">No open lines available for this purchase order.</p>
        </div>
        <div v-else class="table-scroll">
          <table>
            <thead>
              <tr>
                <th style="width:48px">Select</th>
                <th style="width:66px">PO Line</th>
                <th style="width:100px">Item Code</th>
                <th>Item Name</th>
                <th style="width:55px">UOM</th>
                <th style="width:90px">Ordered</th>
                <th style="width:90px">Received</th>
                <th style="width:90px">Open</th>
                <th style="width:110px">Receive Qty</th>
                <th style="min-width:130px">Actual Site</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="line in lines" :key="line.id" :class="{ 'row-selected': line.selected }">
                <td style="text-align:center">
                  <input type="checkbox" v-model="line.selected" class="checkbox" />
                </td>
                <td>{{ line.lineNo }}</td>
                <td>{{ line.itemCode }}</td>
                <td>{{ line.itemName }}</td>
                <td>{{ line.uom }}</td>
                <td>{{ line.qtyOrdered }}</td>
                <td>{{ line.qtyReceived }}</td>
                <td data-testid="open-qty">{{ line.qtyOpenForGr }}</td>
                <td>
                  <input
                    data-testid="receive-qty"
                    v-model.number="line.receiveQty"
                    type="number"
                    min="0"
                    :max="line.qtyOpenForGr"
                    step="1"
                    :disabled="!line.selected"
                    placeholder="0"
                  />
                </td>
                <td>
                  <input
                    v-model="line.actualSiteCode"
                    type="text"
                    placeholder="Type..."
                    :disabled="!line.selected"
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card-panel summary-panel">
        <div class="summary-item">
          <p class="summary-label">Selected Lines</p>
          <p class="summary-value">{{ selectedCount }}</p>
        </div>
        <div class="summary-item summary-item--right">
          <p class="summary-label">Total Receive Qty</p>
          <p class="summary-value summary-value--total">{{ totalReceiveQty }}</p>
        </div>
      </div>

      <div class="btn-group">
        <RouterLink to="/goods-receipts" class="btn btn-outline">Cancel</RouterLink>
        <button class="btn btn-amber" type="submit" :disabled="isSaving || isLoadingLines">
          {{ isSaving ? 'Saving...' : 'Save As Draft' }}
        </button>
        <button class="btn btn-primary" type="button" @click="handleCreateAndPost" :disabled="isSaving || isLoadingLines">
          {{ isSaving ? 'Posting...' : 'Create + Post' }}
        </button>
      </div>
    </form>
  </section>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { api } from '../api';

const router = useRouter();
const isSaving = ref(false);
const isLoadingLines = ref(false);
const errorMessage = ref('');
const submittedPurchaseOrders = ref([]);
const lines = ref([]);

const form = reactive({
  poId: '',
  receiptDate: new Date().toISOString().slice(0, 10),
  notes: '',
});

const selectedLines = computed(() => lines.value.filter((line) => line.selected));
const selectedCount = computed(() => selectedLines.value.length);
const totalReceiveQty = computed(() =>
  selectedLines.value.reduce((sum, line) => sum + Number(line.receiveQty || 0), 0)
);

function normalizeError(error) {
  if (error?.status === 422) {
    return error.message;
  }

  return error?.message || 'Unexpected error happened';
}

function toUiLine(line) {
  return {
    ...line,
    selected: false,
    receiveQty: 0,
    actualSiteCode: line.siteCode || '',
  };
}

async function loadSubmittedPurchaseOrders() {
  const result = await api.listPurchaseOrders();
  submittedPurchaseOrders.value = (result.items || []).filter((item) => item.status === 'SUBMITTED');
}

async function loadOpenLines() {
  if (!form.poId) {
    lines.value = [];
    return;
  }

  isLoadingLines.value = true;
  errorMessage.value = '';

  try {
    const payload = await api.getPurchaseOrderOpenLines(form.poId);
    lines.value = (payload.openLines || []).map(toUiLine);
  } catch (error) {
    errorMessage.value = normalizeError(error);
  } finally {
    isLoadingLines.value = false;
  }
}

function handlePoChange() {
  lines.value = [];
  if (form.poId) {
    loadOpenLines();
  }
}

function buildPayload() {
  if (!form.poId) {
    throw new Error('Purchase order is required');
  }

  const selected = selectedLines.value;
  if (selected.length === 0) {
    throw new Error('Please select at least one PO line');
  }

  const payloadLines = selected.map((line, index) => {
    const qtyReceived = Number(line.receiveQty);
    if (!qtyReceived || qtyReceived <= 0) {
      throw new Error(`Line ${index + 1} (${line.itemCode}): Receive qty must be greater than 0`);
    }

    if (qtyReceived > Number(line.qtyOpenForGr)) {
      throw new Error(
        `Line ${index + 1} (${line.itemCode}): receive qty ${qtyReceived} exceeds open qty ${line.qtyOpenForGr}`
      );
    }

    if (!line.actualSiteCode || !String(line.actualSiteCode).trim()) {
      throw new Error(`Line ${index + 1} (${line.itemCode}): Actual site is required`);
    }

    return {
      poLineId: line.id,
      qtyReceived,
      actualSiteCode: String(line.actualSiteCode).trim(),
    };
  });

  return {
    poId: form.poId,
    receiptDate: form.receiptDate || null,
    notes: form.notes || null,
    lines: payloadLines,
  };
}

async function handleCreateDraft() {
  errorMessage.value = '';
  isSaving.value = true;

  try {
    const created = await api.createGoodsReceipt(buildPayload());
    router.push({ name: 'goods-receipts-list', query: { created: created.grNumber } });
  } catch (error) {
    errorMessage.value = normalizeError(error);
  } finally {
    isSaving.value = false;
  }
}

async function handleCreateAndPost() {
  errorMessage.value = '';
  isSaving.value = true;

  try {
    const created = await api.createGoodsReceipt(buildPayload());
    const posted = await api.postGoodsReceipt(created.id);
    router.push({ name: 'goods-receipts-list', query: { posted: posted.grNumber } });
  } catch (error) {
    errorMessage.value = normalizeError(error);
  } finally {
    isSaving.value = false;
  }
}

onMounted(async () => {
  try {
    await loadSubmittedPurchaseOrders();
  } catch (error) {
    errorMessage.value = normalizeError(error);
  }
});
</script>

<style scoped>
.table-scroll { overflow-x: auto; }
table input[type="number"],
table input[type="text"] {
  width: 100%;
  padding: 6px 8px;
  border: 1px solid var(--border);
  border-radius: var(--radius-input);
  font-family: inherit;
  font-size: 13px;
  box-sizing: border-box;
}
table input:focus { border-color: var(--primary); outline: none; }
table input:disabled { background: var(--bg-subtle, #f5f5f5); color: #999; cursor: not-allowed; }
.row-selected td { background: var(--bg-selected, #fff8f9); }
.checkbox { width: 16px; height: 16px; accent-color: var(--primary); cursor: pointer; }
.summary-panel {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  margin-bottom: 16px;
}
.summary-item { display: flex; flex-direction: column; gap: 4px; }
.summary-item--right { text-align: right; }
.summary-label { font-size: 13px; color: var(--text-muted, #666); margin: 0; }
.summary-value { font-size: 20px; font-weight: 600; margin: 0; }
.summary-value--total { font-size: 28px; }
.btn-amber {
  background: #f5a623;
  color: #fff;
  border: none;
  padding: 10px 20px;
  border-radius: var(--radius-btn, 6px);
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
}
.btn-amber:hover { background: #e09510; }
</style>
