<template>
  <section>
    <div class="page-header">
      <div class="page-header-left">
        <RouterLink to="/goods-receipts" class="back-btn" title="Back to list">&#8592;</RouterLink>
        <div>
          <h2>Detail Goods Receipt</h2>
          <p class="muted">{{ goodsReceipt?.grNumber || '-' }} - Goods receipt information detail</p>
        </div>
      </div>
      <div class="btn-group" v-if="goodsReceipt">
        <button
          v-if="goodsReceipt.status === 'DRAFT'"
          class="btn btn-primary"
          :disabled="isPosting"
          @click="handlePost"
        >
          {{ isPosting ? 'Posting...' : 'Post GR' }}
        </button>
      </div>
    </div>

    <p v-if="errorMessage" class="error">{{ errorMessage }}</p>

    <div class="card-panel" v-if="goodsReceipt">
      <p class="form-section-title">GR Header</p>
      <div class="form-row">
        <div class="form-group">
          <label>GR Number</label>
          <input :value="goodsReceipt.grNumber" disabled />
        </div>
        <div class="form-group">
          <label>PO Number</label>
          <input :value="goodsReceipt.poNumber" disabled />
        </div>
        <div class="form-group">
          <label>Status</label>
          <span class="status-badge" :class="goodsReceipt.status.toLowerCase()">{{ goodsReceipt.status }}</span>
        </div>
        <div class="form-group">
          <label>Receipt Date</label>
          <input :value="goodsReceipt.receiptDate || '-'" disabled />
        </div>
      </div>
      <div class="form-group full">
        <label>Notes</label>
        <textarea :value="goodsReceipt.notes || '-'" disabled rows="3" />
      </div>
    </div>

    <div class="card-panel" v-if="goodsReceipt">
      <p class="form-section-title">GR Lines</p>
      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th style="width:50px">Line</th>
              <th>Item Code</th>
              <th>Item Name</th>
              <th style="width:90px">QTY Ordered</th>
              <th style="width:90px">QTY Received</th>
              <th style="width:90px">QTY Open</th>
              <th style="width:90px">QTY This GR</th>
              <th style="width:60px">UOM</th>
              <th style="width:110px">Site</th>
              <th style="width:110px">Actual Site</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="line in goodsReceipt.lines" :key="line.id">
              <td>{{ line.lineNo }}</td>
              <td>{{ line.itemCode }}</td>
              <td>{{ line.itemName }}</td>
              <td>{{ line.qtyOrdered }}</td>
              <td>{{ line.qtyReceivedToDate }}</td>
              <td>{{ line.qtyOpenForGr }}</td>
              <td>{{ line.qtyReceived }}</td>
              <td>{{ line.uom }}</td>
              <td>{{ line.siteCode }}</td>
              <td>{{ line.actualSiteCode }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="!goodsReceipt && !errorMessage" class="card-panel">
      <div class="empty-state">
        <p class="muted">Loading...</p>
      </div>
    </div>
  </section>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { api } from '../api';

const route = useRoute();
const router = useRouter();

const goodsReceipt = ref(null);
const errorMessage = ref('');
const isPosting = ref(false);

async function load() {
  errorMessage.value = '';
  try {
    goodsReceipt.value = await api.getGoodsReceipt(route.params.id);
  } catch (error) {
    errorMessage.value = error?.message || 'Failed to load goods receipt';
  }
}

async function handlePost() {
  errorMessage.value = '';
  isPosting.value = true;

  try {
    const posted = await api.postGoodsReceipt(route.params.id);
    router.push({ name: 'goods-receipts-list', query: { posted: posted.grNumber } });
  } catch (error) {
    errorMessage.value = error?.message || 'Failed to post goods receipt';
  } finally {
    isPosting.value = false;
  }
}

onMounted(load);
</script>

<style scoped>
.form-group input:disabled,
.form-group textarea:disabled {
  background: var(--white);
  color: var(--text);
  cursor: default;
  opacity: 1;
}
.table-scroll { overflow-x: auto; }
</style>
