<template>
  <div class="card-panel">
    <p class="form-section-title">PO Header</p>
    <div class="form-row">
      <div class="form-group">
        <label>Vendor</label>
        <input v-model="header.vendor" placeholder="Type..." />
      </div>
      <div class="form-group">
        <label>Needed By date</label>
        <input v-model="header.neededByDate" type="date" />
      </div>
      <div class="form-group">
        <label>Currency</label>
        <input v-model="header.currency" placeholder="IDR..." />
      </div>
      <div class="form-group">
        <label>Payment Terms</label>
        <input v-model="header.paymentTerms" placeholder="Type..." />
      </div>
    </div>
    <div class="form-group full">
      <label>Notes</label>
      <textarea v-model="header.notes" placeholder="Type..." rows="3" />
    </div>
  </div>
</template>

<script setup>
defineProps({
  header: { type: Object, required: true },
});
</script>

<style scoped>
.form-row { display: flex; gap: 16px; flex-wrap: wrap; margin-bottom: 12px; }
.form-group { flex: 1; min-width: 180px; display: flex; flex-direction: column; gap: 4px; }
.form-group.full { width: 100%; flex: unset; }
label { font-size: 13px; color: var(--text-muted, #666); }
input, textarea {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-input);
  font-family: inherit;
  font-size: 13px;
  box-sizing: border-box;
}
input:focus, textarea:focus { border-color: var(--primary); outline: none; }
</style>
