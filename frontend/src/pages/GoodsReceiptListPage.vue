<template>
  <section>
    <div class="page-header">
      <div>
        <h2>Goods Receipts</h2>
        <p class="muted">All goods receipts created from submitted purchase orders</p>
      </div>
      <div class="btn-group">
        <RouterLink to="/goods-receipts/new" class="btn btn-outline">+ New GR</RouterLink>
      </div>
    </div>

    <p v-if="flashMessage" class="success">{{ flashMessage }}</p>
    <p v-if="errorMessage" class="error">{{ errorMessage }}</p>

    <div class="card-panel">
      <div v-if="isLoading" class="empty-state">
        <p class="muted">Loading...</p>
      </div>
      <div v-else-if="items.length === 0" class="empty-state">
        <p class="muted">No goods receipts found. Create one from submitted PO open lines.</p>
      </div>
      <table v-else>
        <thead>
          <tr>
            <th>GR Number</th>
            <th>PO Number</th>
            <th>Vendor</th>
            <th>Status</th>
            <th>Receipt Date</th>
            <th style="width:100px">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in items" :key="item.id">
            <td>
              <RouterLink :to="`/goods-receipts/${item.id}`">{{ item.grNumber }}</RouterLink>
            </td>
            <td>{{ item.poNumber }}</td>
            <td>{{ item.vendorName }}</td>
            <td>
              <span class="status-badge" :class="item.status.toLowerCase()">{{ item.status }}</span>
            </td>
            <td>{{ item.receiptDate || '-' }}</td>
            <td>
              <RouterLink :to="`/goods-receipts/${item.id}`" class="btn btn-sm btn-outline">View</RouterLink>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { api } from '../api';

const items = ref([]);
const isLoading = ref(false);
const errorMessage = ref('');
const flashMessage = ref('');
const route = useRoute();
const router = useRouter();

onMounted(async () => {
  if (route.query.created) {
    flashMessage.value = `Draft GR ${route.query.created} has been created.`;
  } else if (route.query.posted) {
    flashMessage.value = `GR ${route.query.posted} has been posted.`;
  }

  if (flashMessage.value) {
    router.replace({ query: {} });
    setTimeout(() => {
      flashMessage.value = '';
    }, 5000);
  }

  isLoading.value = true;
  try {
    const result = await api.listGoodsReceipts();
    items.value = result.items || [];
  } catch (error) {
    errorMessage.value = error?.message || 'Failed to load goods receipts';
  } finally {
    isLoading.value = false;
  }
});
</script>

<style scoped>
.btn-sm {
  padding: 4px 10px;
  font-size: 12px;
}
.success { color: #2e7d32; font-size: 13px; }
</style>
