<template>
  <section>
    <div class="page-header">
      <div>
        <h2>Purchase Orders</h2>
        <p class="muted">All purchase orders across vendors</p>
      </div>
      <div class="btn-group">
        <RouterLink to="/purchase-orders/new" class="btn btn-outline">+ New PO</RouterLink>
      </div>
    </div>

    <p v-if="flashMessage" class="success">{{ flashMessage }}</p>
    <p v-if="errorMessage" class="error">{{ errorMessage }}</p>

    <div class="card-panel">
      <div v-if="isLoading" class="empty-state">
        <p class="muted">Loading...</p>
      </div>
      <div v-else-if="items.length === 0" class="empty-state">
        <p class="muted">No purchase orders found. Create one from approved PR lines.</p>
      </div>
      <table v-else>
        <thead>
          <tr>
            <th>PO Number</th>
            <th>Vendor</th>
            <th>Status</th>
            <th>Created</th>
            <th style="width:100px">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in items" :key="item.id">
            <td>
              <RouterLink :to="`/purchase-orders/${item.id}`">{{ item.poNumber }}</RouterLink>
            </td>
            <td>{{ item.vendorName }}</td>
            <td>
              <span class="status-badge" :class="item.status.toLowerCase()">{{ item.status }}</span>
            </td>
            <td>{{ item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '-' }}</td>
            <td>
              <RouterLink :to="`/purchase-orders/${item.id}`" class="btn btn-sm btn-outline">View</RouterLink>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { api } from '../api';

const items = ref([]);
const isLoading = ref(false);
const errorMessage = ref('');
const route = useRoute();

const flashMessage = ref(
  route.query.created
    ? `Draft PO ${route.query.created} has been created.`
    : route.query.submitted
    ? `PO ${route.query.submitted} has been submitted.`
    : ''
);

onMounted(async () => {
  isLoading.value = true;
  try {
    const result = await api.listPurchaseOrders();
    items.value = result.items || [];
  } catch (error) {
    errorMessage.value = error?.message || 'Failed to load purchase orders';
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
