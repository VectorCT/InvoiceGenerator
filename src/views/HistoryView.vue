<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useInvoiceStore } from '../stores/invoiceStore'
import { formatCurrency } from '../utils/invoice'

const store = useInvoiceStore()
const router = useRouter()

const statusFilter = ref('All')
const searchText = ref('')

const filteredInvoices = computed(() => {
  return store.sortedInvoices.filter((invoice) => {
    const statusOk = statusFilter.value === 'All' || invoice.status === statusFilter.value

    const needle = searchText.value.trim().toLowerCase()
    const haystack = [
      invoice.invoiceNumber,
      invoice.client?.name,
      invoice.invoiceDate,
      invoice.status,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    const searchOk = !needle || haystack.includes(needle)

    return statusOk && searchOk
  })
})

function openInvoice(invoiceId) {
  router.push({ name: 'invoice-edit', params: { id: invoiceId } })
}

function duplicateInvoice(invoice) {
  const copy = JSON.parse(JSON.stringify(invoice))
  copy.id = ''
  copy.status = 'Draft'
  copy.invoiceDate = new Date().toISOString().slice(0, 10)
  copy.dueDate = ''
  copy.invoiceNumber = store.nextInvoiceNumber(copy.invoiceDate)
  const saved = store.upsertInvoice(copy)
  router.push({ name: 'invoice-edit', params: { id: saved.id } })
}

function deleteInvoice(invoiceId) {
  store.deleteInvoice(invoiceId)
}
</script>

<template>
  <section class="layout-grid one-col-layout">
    <article class="panel">
      <div class="panel-head">
        <h2>Invoice History</h2>
        <p>Reopen, duplicate, and manage past invoices.</p>
      </div>

      <div class="field-grid two-col history-filters">
        <label>
          Search
          <input v-model="searchText" type="text" placeholder="Invoice number, client, date..." />
        </label>
        <label>
          Status
          <select v-model="statusFilter">
            <option>All</option>
            <option>Draft</option>
            <option>Issued</option>
            <option>Paid</option>
          </select>
        </label>
      </div>

      <div v-if="!filteredInvoices.length" class="empty-state">No invoices match this filter.</div>

      <div v-else class="table-wrap">
        <table class="invoice-table history-table">
          <thead>
            <tr>
              <th>Invoice #</th>
              <th>Date</th>
              <th>Client</th>
              <th>Status</th>
              <th>Total</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="invoice in filteredInvoices" :key="invoice.id">
              <td>{{ invoice.invoiceNumber }}</td>
              <td>{{ invoice.invoiceDate }}</td>
              <td>{{ invoice.client?.name || '-' }}</td>
              <td>{{ invoice.status }}</td>
              <td>{{ formatCurrency(invoice.totals?.grandTotal || 0) }}</td>
              <td>
                <div class="inline-row">
                  <button type="button" class="ghost" @click="openInvoice(invoice.id)">Open</button>
                  <button type="button" class="ghost" @click="duplicateInvoice(invoice)">Duplicate</button>
                  <button type="button" class="danger" @click="deleteInvoice(invoice.id)">Delete</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </article>
  </section>
</template>
