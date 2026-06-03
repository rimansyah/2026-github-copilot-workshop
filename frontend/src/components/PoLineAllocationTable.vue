<template>
  <div class="card-panel">
    <div class="card-panel-header">
      <p class="form-section-title" style="margin:0">Approved PR Lines</p>
      <button type="button" class="btn btn-outline" @click="$emit('refresh-lines')">Refresh Open Lines</button>
    </div>

    <div v-if="lines.length === 0" class="empty-state">
      <p class="muted">No approved PR lines available. Click "Refresh Open Lines" to load.</p>
    </div>

    <div v-else class="table-scroll">
      <table>
        <thead>
          <tr>
            <th style="width:48px">Select</th>
            <th style="width:72px">PR No</th>
            <th style="width:60px">PR Line</th>
            <th style="width:90px">Item Code</th>
            <th>Item Name</th>
            <th style="width:55px">UOM</th>
            <th style="width:90px">Requested QTY</th>
            <th style="width:85px">Allocated QTY</th>
            <th style="width:90px">Remaining QTY</th>
            <th style="width:90px">Order QTY</th>
            <th style="min-width:120px">Delivery Address</th>
            <th style="width:130px">Delivery Date</th>
            <th style="width:100px">Unit Price</th>
            <th style="width:110px">Line Ammount</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(line, index) in lines" :key="index" :class="{ 'row-selected': line.selected }">
            <td style="text-align:center">
              <input type="checkbox" v-model="line.selected" class="checkbox" />
            </td>
            <td>{{ line.prNo }}</td>
            <td>{{ line.prLine }}</td>
            <td>{{ line.itemCode }}</td>
            <td>{{ line.itemName }}</td>
            <td>{{ line.uom }}</td>
            <td>{{ line.requestedQty }}</td>
            <td>{{ line.allocatedQty }}</td>
            <td data-testid="remaining-qty">{{ line.remainingQty }}</td>
            <td>
              <input
                data-testid="order-qty"
                v-model.number="line.orderQty"
                type="number"
                min="0"
                :max="line.remainingQty"
                step="1"
                placeholder="0"
                :disabled="!line.selected"
              />
            </td>
            <td>
              <input
                v-model="line.deliveryAddress"
                placeholder="Type..."
                :disabled="!line.selected"
              />
            </td>
            <td>
              <input
                v-model="line.deliveryDate"
                type="date"
                :disabled="!line.selected"
              />
            </td>
            <td>
              <input
                v-model.number="line.unitPrice"
                type="number"
                min="0"
                step="0.01"
                placeholder="0"
                :disabled="!line.selected"
              />
            </td>
            <td class="amount-cell">
              {{ formatAmount(line.orderQty * line.unitPrice) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
defineProps({
  lines: { type: Array, required: true },
});
defineEmits(['refresh-lines']);

function formatAmount(value) {
  if (!value) return '0';
  return Number(value).toLocaleString();
}
</script>

<style scoped>
.card-panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.table-scroll { overflow-x: auto; }
table { min-width: 900px; }
table input[type="number"],
table input[type="text"],
table input[type="date"] {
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
.checkbox { width: 16px; height: 16px; accent-color: var(--primary); cursor: pointer; }
.row-selected td { background: var(--bg-selected, #fff8f9); }
.amount-cell { text-align: right; padding-right: 10px; font-size: 13px; white-space: nowrap; }
.empty-state { padding: 24px 0; }
</style>
