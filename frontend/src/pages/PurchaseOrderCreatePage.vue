<template>
  <section>
    <div class="page-header">
      <div class="page-header-left">
        <RouterLink to="/purchase-orders" class="back-btn" title="Back to list">&#8592;</RouterLink>
        <div>
          <h2>Create Purchase Order</h2>
          <p class="muted">Pick approved PR lines and allocate order quantities</p>
        </div>
      </div>
    </div>

    <p v-if="successMessage" class="success">{{ successMessage }}</p>
    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

    <form @submit.prevent="handleSubmit">
      <PoHeaderForm :header="form.header" />

      <PoLineAllocationTable :lines="form.lines" @refresh-lines="loadOpenLines" />

      <!-- PO Summary -->
      <div class="card-panel summary-panel">
        <div class="summary-item">
          <p class="summary-label">Selected Lines</p>
          <p class="summary-value">{{ selectedCount }}</p>
        </div>
        <div class="summary-item summary-item--right">
          <p class="summary-label">Estimated Total</p>
          <p class="summary-value summary-value--total">{{ formatAmount(estimatedTotal) }}</p>
        </div>
      </div>

      <!-- Action buttons -->
      <div class="btn-group">
        <RouterLink to="/purchase-orders" class="btn btn-outline">Cancel</RouterLink>
        <button class="btn btn-amber" type="submit" :disabled="isSaving || isLoadingLines">
          {{ isSaving ? 'Saving...' : 'Save As Draft' }}
        </button>
        <button class="btn btn-primary" type="button" @click="handleSubmitPO" :disabled="isSaving || isLoadingLines">
          {{ isSaving ? 'Submitting...' : 'Submit PO' }}
        </button>
      </div>
    </form>
  </section>
</template>

<script setup>
import { reactive, ref, computed, onMounted } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import PoHeaderForm from '../components/PoHeaderForm.vue';
import PoLineAllocationTable from '../components/PoLineAllocationTable.vue';
import { api } from '../api';

const errorMessage = ref('');
const successMessage = ref('');
const isLoadingLines = ref(false);
const isSaving = ref(false);
const router = useRouter();
const PR_STATUS_APPROVED = 'APPROVED';

const form = reactive({
  header: {
    vendor: '',
    neededByDate: '',
    currency: 'IDR',
    paymentTerms: '',
    notes: '',
  },
  lines: [],
});

function normalizeError(error) {
  if (error?.status === 422) {
    return error.message;
  }

  return error?.message || 'Unexpected error happened';
}

function toUiLine(requisition, line) {
  return {
    id: line.id,
    selected: false,
    prNo: requisition.prNumber,
    prLine: line.lineNo,
    itemCode: line.itemCode,
    itemName: line.itemName,
    uom: line.uom,
    requestedQty: Number(line.qtyRequested || 0),
    allocatedQty: Number(line.qtyAllocated || 0),
    remainingQty: Number(line.qtyOpenForPo || 0),
    orderQty: 0,
    deliveryAddress: '',
    deliveryDate: line.requiredDate || '',
    unitPrice: Number(line.estUnitPrice || 0),
    siteCode: line.siteCode,
    requiredDate: line.requiredDate || null,
  };
}

async function loadOpenLines({ preservePrevious = true, suppressError = false } = {}) {
  isLoadingLines.value = true;
  if (!suppressError) {
    errorMessage.value = '';
  }

  const previousLineState = new Map(
    form.lines.map((line) => [line.id, {
      selected: line.selected,
      orderQty: line.orderQty,
      deliveryAddress: line.deliveryAddress,
      deliveryDate: line.deliveryDate,
      unitPrice: line.unitPrice,
    }])
  );

  try {
    const requisitionList = await api.listRequisitions();
    const approvedRequisitions = (requisitionList.items || [])
      .filter((item) => item.status === PR_STATUS_APPROVED);

    const openLineResponses = await Promise.all(
      approvedRequisitions.map(async (requisition) => {
        const payload = await api.getRequisitionOpenLines(requisition.id);
        return (payload.openLines || []).map((line) => toUiLine(payload.requisition, line));
      })
    );

    const mergedLines = openLineResponses
      .flat()
      .map((line) => {
        if (!preservePrevious) {
          return line;
        }

        const previous = previousLineState.get(line.id);
        if (!previous) {
          return line;
        }

        return {
          ...line,
          selected: previous.selected,
          orderQty: previous.orderQty,
          deliveryAddress: previous.deliveryAddress,
          deliveryDate: previous.deliveryDate,
          unitPrice: previous.unitPrice,
        };
      });

    form.lines = mergedLines;
  } catch (error) {
    if (!suppressError) {
      errorMessage.value = normalizeError(error);
    }
  } finally {
    isLoadingLines.value = false;
  }
}

function buildPayload() {
  const vendorName = form.header.vendor.trim();
  if (!vendorName) {
    throw new Error('Vendor is required');
  }

  const selected = form.lines.filter((line) => line.selected);
  if (selected.length === 0) {
    throw new Error('Please select at least one PR line');
  }

  const lines = selected.map((line, index) => {
    if (!line.itemCode || !line.itemName || !line.uom || !line.siteCode) {
      throw new Error(`Line ${index + 1}: Missing required item information`);
    }

    if (!Number(line.orderQty) || Number(line.orderQty) <= 0) {
      throw new Error(`Line ${index + 1} (${line.itemCode}): Order QTY must be greater than 0`);
    }

    if (Number(line.orderQty) > Number(line.remainingQty)) {
      throw new Error(
        `Line ${index + 1} (${line.itemCode}): order qty ${line.orderQty} exceeds remaining ${line.remainingQty}`
      );
    }

    if (Number(line.unitPrice) < 0) {
      throw new Error(`Line ${index + 1} (${line.itemCode}): Unit price cannot be negative`);
    }

    return {
      prLineId: line.id,
      itemCode: line.itemCode,
      itemName: line.itemName,
      qtyOrdered: Number(line.orderQty),
      unitPrice: Number(line.unitPrice || 0),
      uom: line.uom,
      siteCode: line.siteCode,
      requiredDate: line.deliveryDate || line.requiredDate || null,
    };
  });

  return {
    vendorName,
    lines,
  };
}

const selectedLines = computed(() => form.lines.filter(l => l.selected));
const selectedCount = computed(() => selectedLines.value.length);
const estimatedTotal = computed(() =>
  selectedLines.value.reduce((sum, l) => sum + (l.orderQty || 0) * (l.unitPrice || 0), 0)
);

function formatAmount(value) {
  return Number(value).toLocaleString();
}

async function handleSubmit() {
  errorMessage.value = '';
  successMessage.value = '';
  isSaving.value = true;

  try {
    const created = await api.createPurchaseOrder(buildPayload());
    router.push({ name: 'purchase-orders-list', query: { created: created.poNumber } });
  } catch (error) {
    errorMessage.value = normalizeError(error);
  } finally {
    isSaving.value = false;
  }
}

async function handleSubmitPO() {
  errorMessage.value = '';
  successMessage.value = '';
  isSaving.value = true;

  try {
    const created = await api.createPurchaseOrder(buildPayload());
    const submitted = await api.submitPurchaseOrder(created.id);
    router.push({ name: 'purchase-orders-list', query: { submitted: submitted.poNumber } });
  } catch (error) {
    errorMessage.value = normalizeError(error);
  } finally {
    isSaving.value = false;
  }
}

onMounted(loadOpenLines);
</script>

<style scoped>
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
.success { color: #2e7d32; font-size: 13px; }
</style>
