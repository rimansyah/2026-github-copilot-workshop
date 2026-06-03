<template>
  <section>
    <div class="page-header">
      <div class="page-header-left">
        <RouterLink to="/purchase-orders" class="back-btn" title="Back to list">&#8592;</RouterLink>
        <div>
          <h2>Detail Purchase Order</h2>
          <p class="muted">{{ po?.poNumber || '-' }} &mdash; Purchase Order information detail</p>
        </div>
      </div>
      <div class="btn-group" v-if="po">
        <button
          v-if="po.status === 'DRAFT'"
          class="btn btn-primary"
          :disabled="isSubmitting"
          @click="handleSubmit"
        >
          {{ isSubmitting ? 'Submitting...' : 'Submit PO' }}
        </button>
      </div>
    </div>

    <p v-if="errorMessage" class="error">{{ errorMessage }}</p>

    <!-- PO Header card -->
    <div class="card-panel" v-if="po">
      <p class="form-section-title">PO Header</p>
      <div class="form-row">
        <div class="form-group">
          <label>PO Number</label>
          <input :value="po.poNumber" disabled />
        </div>
        <div class="form-group">
          <label>Vendor</label>
          <input :value="po.vendorName" disabled />
        </div>
        <div class="form-group">
          <label>Status</label>
          <span class="status-badge" :class="po.status.toLowerCase()">{{ po.status }}</span>
        </div>
        <div class="form-group">
          <label>Created</label>
          <input :value="po.createdAt ? new Date(po.createdAt).toLocaleDateString() : '-'" disabled />
        </div>
      </div>
    </div>

    <!-- PO Lines card -->
    <div class="card-panel" v-if="po">
      <p class="form-section-title">PO Lines</p>
      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th style="width:50px">Line</th>
              <th>Item Code</th>
              <th>Item Name</th>
              <th style="width:90px">QTY Ordered</th>
              <th style="width:90px">QTY Received</th>
              <th style="width:55px">UOM</th>
              <th style="width:110px">Unit Price</th>
              <th style="width:110px">Line Amount</th>
              <th style="width:80px">Site</th>
              <th style="width:110px">Required Date</th>
              <th>PR Source</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="line in po.lines" :key="line.id">
              <td>{{ line.lineNo }}</td>
              <td>{{ line.itemCode }}</td>
              <td>{{ line.itemName }}</td>
              <td>{{ line.qtyOrdered }}</td>
              <td>{{ line.qtyReceived }}</td>
              <td>{{ line.uom }}</td>
              <td class="amount-cell">{{ formatAmount(line.unitPrice) }}</td>
              <td class="amount-cell">{{ formatAmount(line.qtyOrdered * line.unitPrice) }}</td>
              <td>{{ line.siteCode }}</td>
              <td>{{ line.requiredDate || '-' }}</td>
              <td>
                <span v-for="alloc in line.allocations" :key="alloc.prLineId" class="pr-tag">
                  {{ alloc.prNumber }}
                </span>
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td colspan="7" style="text-align:right; font-weight:600; padding-right:8px;">Total</td>
              <td class="amount-cell" style="font-weight:600;">{{ formatAmount(totalAmount) }}</td>
              <td colspan="3"></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>

    <div v-if="!po && !errorMessage" class="card-panel">
      <div class="empty-state">
        <p class="muted">Loading...</p>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { api } from '../api';

const route = useRoute();
const router = useRouter();
const po = ref(null);
const errorMessage = ref('');
const isSubmitting = ref(false);

const totalAmount = computed(() =>
  (po.value?.lines || []).reduce((sum, l) => sum + l.qtyOrdered * l.unitPrice, 0)
);

function formatAmount(value) {
  if (!value && value !== 0) return '-';
  return Number(value).toLocaleString();
}

async function load() {
  errorMessage.value = '';
  try {
    po.value = await api.getPurchaseOrder(route.params.id);
  } catch (error) {
    errorMessage.value = error?.message || 'Failed to load purchase order';
  }
}

async function handleSubmit() {
  errorMessage.value = '';
  isSubmitting.value = true;
  try {
    const submitted = await api.submitPurchaseOrder(route.params.id);
    router.push({ name: 'purchase-orders-list', query: { submitted: submitted.poNumber } });
  } catch (error) {
    errorMessage.value = error?.message || 'Failed to submit purchase order';
  } finally {
    isSubmitting.value = false;
  }
}

onMounted(load);
</script>

<style scoped>
.form-group input:disabled {
  background: var(--white);
  color: var(--text);
  cursor: default;
  opacity: 1;
}
.table-scroll { overflow-x: auto; }
.amount-cell { text-align: right; padding-right: 10px; white-space: nowrap; }
.pr-tag {
  display: inline-block;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 4px;
  padding: 2px 6px;
  font-size: 11px;
  color: var(--text-muted);
}
</style>
