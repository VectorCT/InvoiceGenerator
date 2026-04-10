<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import { useInvoiceStore } from '../stores/invoiceStore'
import { calculateLineTotal, calculateTotals, formatCurrency, getValidationErrors } from '../utils/invoice'

const store = useInvoiceStore()
const route = useRoute()
const router = useRouter()

const previewRef = ref(null)
const saving = ref(false)
const exportBusy = ref(false)
const validationErrors = ref([])

const invoice = reactive(store.buildDraftInvoice())

const totals = computed(() => calculateTotals(invoice.items))
const isEditing = computed(() => Boolean(invoice.id))

function applyExistingInvoice(invoiceId) {
  const existing = store.getInvoice(invoiceId)
  if (!existing) return

  Object.assign(invoice, JSON.parse(JSON.stringify(existing)))
}

function resetToNewInvoice() {
  Object.assign(invoice, store.buildDraftInvoice())
  validationErrors.value = []
}

onMounted(() => {
  if (route.params.id) {
    applyExistingInvoice(route.params.id)
  }
})

watch(
  () => route.params.id,
  (invoiceId) => {
    if (invoiceId) applyExistingInvoice(invoiceId)
    else resetToNewInvoice()
  },
)

watch(
  () => invoice.invoiceDate,
  (newDate, oldDate) => {
    if (isEditing.value) return
    if (!newDate || newDate === oldDate) return
    if (!invoice.invoiceNumber?.startsWith('INV-')) return
    invoice.invoiceNumber = store.nextInvoiceNumber(newDate)
  },
)

watch(
  () => invoice.clientId,
  (clientId) => {
    if (!clientId) return
    store.applyClientToInvoice(invoice, clientId)
  },
)

function addItem() {
  store.addItem(invoice)
}

function removeItem(itemId) {
  store.removeItem(invoice, itemId)
}

function validateInvoice() {
  const errors = getValidationErrors(invoice)
  validationErrors.value = errors
  return !errors.length
}

function saveInvoice(status) {
  if (!validateInvoice()) return

  saving.value = true
  try {
    invoice.status = status
    const saved = store.upsertInvoice(invoice)
    store.updateSellerProfileFromInvoice(invoice)

    if (route.params.id !== saved.id) {
      router.replace({ name: 'invoice-edit', params: { id: saved.id } })
    }
  } finally {
    saving.value = false
  }
}

function printInvoice() {
  window.print()
}

async function exportPdf() {
  if (!previewRef.value) return

  exportBusy.value = true
  try {
    const canvas = await html2canvas(previewRef.value, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
    })

    const imageData = canvas.toDataURL('image/png')
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    })

    const pageWidth = 210
    const pageHeight = 297
    const imgWidth = pageWidth - 20
    const imgHeight = (canvas.height * imgWidth) / canvas.width

    let y = 10
    let remaining = imgHeight

    pdf.addImage(imageData, 'PNG', 10, y, imgWidth, imgHeight)
    remaining -= pageHeight - 20

    while (remaining > 0) {
      pdf.addPage()
      y = 10 - (imgHeight - remaining)
      pdf.addImage(imageData, 'PNG', 10, y, imgWidth, imgHeight)
      remaining -= pageHeight - 20
    }

    const safeInvoice = invoice.invoiceNumber || 'invoice'
    pdf.save(`${safeInvoice}.pdf`)
  } finally {
    exportBusy.value = false
  }
}
</script>

<template>
  <section class="layout-grid">
    <article class="panel form-panel no-print">
      <div class="panel-head">
        <h2>Invoice Editor</h2>
        <p>Capture SA-compliant tax invoice details, line items, VAT, and payment information.</p>
      </div>

      <div v-if="validationErrors.length" class="error-box">
        <p>Please fix the following before saving:</p>
        <ul>
          <li v-for="error in validationErrors" :key="error">{{ error }}</li>
        </ul>
      </div>

      <section class="form-group">
        <h3>Invoice Details</h3>
        <div class="field-grid two-col">
          <label>
            Invoice Number
            <input v-model="invoice.invoiceNumber" type="text" />
          </label>
          <label>
            Status
            <select v-model="invoice.status">
              <option>Draft</option>
              <option>Issued</option>
              <option>Paid</option>
            </select>
          </label>
          <label>
            Invoice Date
            <input v-model="invoice.invoiceDate" type="date" />
          </label>
          <label>
            Due Date
            <input v-model="invoice.dueDate" type="date" />
          </label>
        </div>
      </section>

      <section class="form-group">
        <h3>Seller (Your Business)</h3>
        <div class="field-grid two-col">
          <label>Business Name <input v-model="invoice.seller.businessName" type="text" /></label>
          <label>Registration Number <input v-model="invoice.seller.registrationNumber" type="text" /></label>
          <label>VAT Number <input v-model="invoice.seller.vatNumber" type="text" /></label>
          <label>Email <input v-model="invoice.seller.email" type="email" /></label>
          <label>Phone <input v-model="invoice.seller.phone" type="text" /></label>
          <label>Bank Name <input v-model="invoice.seller.bankName" type="text" /></label>
          <label>Bank Account <input v-model="invoice.seller.bankAccount" type="text" /></label>
          <label>Branch Code <input v-model="invoice.seller.bankBranchCode" type="text" /></label>
          <label class="span-2">Address <textarea v-model="invoice.seller.address" rows="2" /></label>
        </div>
      </section>

      <section class="form-group">
        <h3>Bill To (Client)</h3>
        <div class="field-grid two-col">
          <label class="span-2">
            Select Existing Client
            <div class="inline-row">
              <select v-model="invoice.clientId">
                <option value="">Manual entry</option>
                <option v-for="client in store.sortedClients" :key="client.id" :value="client.id">{{ client.name }}</option>
              </select>
            </div>
          </label>
          <label>Client Name <input v-model="invoice.client.name" type="text" /></label>
          <label>Contact Person <input v-model="invoice.client.contactPerson" type="text" /></label>
          <label>Registration Number <input v-model="invoice.client.registrationNumber" type="text" /></label>
          <label>VAT Number <input v-model="invoice.client.vatNumber" type="text" /></label>
          <label>Email <input v-model="invoice.client.email" type="email" /></label>
          <label>Phone <input v-model="invoice.client.phone" type="text" /></label>
          <label class="span-2">Address <textarea v-model="invoice.client.address" rows="2" /></label>
        </div>
      </section>

      <section class="form-group">
        <div class="section-title-row">
          <h3>Line Items</h3>
          <button type="button" class="ghost" @click="addItem">+ Add Item</button>
        </div>

        <div class="line-item" v-for="item in invoice.items" :key="item.id">
          <div class="field-grid line-grid">
            <label class="span-2">Description <input v-model="item.description" type="text" /></label>
            <label>Qty <input v-model.number="item.quantity" type="number" min="0" step="0.01" /></label>
            <label>Unit Price (ZAR) <input v-model.number="item.unitPrice" type="number" min="0" step="0.01" /></label>
            <label class="check">Taxable (15% VAT)<input v-model="item.taxable" type="checkbox" /></label>
            <div class="line-total">{{ formatCurrency(calculateLineTotal(item)) }}</div>
            <button type="button" class="danger" @click="removeItem(item.id)">Remove</button>
          </div>
        </div>
      </section>

      <section class="form-group">
        <h3>Terms & Notes</h3>
        <div class="field-grid one-col">
          <label>Payment Terms <input v-model="invoice.paymentTerms" type="text" /></label>
          <label>Notes <textarea v-model="invoice.notes" rows="3" /></label>
        </div>
      </section>

      <div class="action-row">
        <button type="button" @click="saveInvoice('Draft')" :disabled="saving">Save Draft</button>
        <button type="button" class="accent" @click="saveInvoice('Issued')" :disabled="saving">Save as Issued</button>
        <button type="button" class="ghost" @click="printInvoice">Print</button>
        <button type="button" class="ghost" @click="exportPdf" :disabled="exportBusy">{{ exportBusy ? 'Exporting...' : 'Export PDF' }}</button>
        <button type="button" class="ghost" @click="resetToNewInvoice">New Invoice</button>
      </div>
    </article>

    <article class="panel preview-panel" ref="previewRef">
      <header class="invoice-header">
        <div>
          <p class="badge">TAX INVOICE</p>
          <h2>{{ invoice.seller.businessName || 'Your Business Name' }}</h2>
          <p>{{ invoice.seller.address || 'Business address' }}</p>
          <p>Reg No: {{ invoice.seller.registrationNumber || 'N/A' }} | VAT No: {{ invoice.seller.vatNumber || 'N/A' }}</p>
          <p>{{ invoice.seller.email || 'email@example.com' }} | {{ invoice.seller.phone || '+27 ...' }}</p>
        </div>
        <div class="meta-box">
          <p><strong>Invoice #:</strong> {{ invoice.invoiceNumber }}</p>
          <p><strong>Date:</strong> {{ invoice.invoiceDate || '-' }}</p>
          <p><strong>Due:</strong> {{ invoice.dueDate || '-' }}</p>
          <p><strong>Status:</strong> {{ invoice.status }}</p>
        </div>
      </header>

      <section class="billto-box">
        <h3>Bill To</h3>
        <p><strong>{{ invoice.client.name || 'Client Name' }}</strong></p>
        <p>{{ invoice.client.contactPerson }}</p>
        <p>{{ invoice.client.address || 'Client address' }}</p>
        <p>Reg No: {{ invoice.client.registrationNumber || 'N/A' }} | VAT No: {{ invoice.client.vatNumber || 'N/A' }}</p>
        <p>{{ invoice.client.email }} {{ invoice.client.phone ? ' | ' + invoice.client.phone : '' }}</p>
      </section>

      <table class="invoice-table">
        <thead>
          <tr>
            <th>Description</th>
            <th>Qty</th>
            <th>Unit Price</th>
            <th>Taxable</th>
            <th>Line Total</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in invoice.items" :key="item.id">
            <td>{{ item.description || '-' }}</td>
            <td>{{ item.quantity }}</td>
            <td>{{ formatCurrency(item.unitPrice) }}</td>
            <td>{{ item.taxable ? 'Yes' : 'No' }}</td>
            <td>{{ formatCurrency(calculateLineTotal(item)) }}</td>
          </tr>
        </tbody>
      </table>

      <section class="totals-grid">
        <p><span>Subtotal:</span><strong>{{ formatCurrency(totals.subtotal) }}</strong></p>
        <p><span>Taxable Amount:</span><strong>{{ formatCurrency(totals.taxableSubtotal) }}</strong></p>
        <p><span>VAT (15%):</span><strong>{{ formatCurrency(totals.vatTotal) }}</strong></p>
        <p class="grand"><span>Total Due:</span><strong>{{ formatCurrency(totals.grandTotal) }}</strong></p>
      </section>

      <footer class="invoice-footer">
        <p><strong>Payment Terms:</strong> {{ invoice.paymentTerms }}</p>
        <p v-if="invoice.notes"><strong>Notes:</strong> {{ invoice.notes }}</p>
        <p><strong>Bank:</strong> {{ invoice.seller.bankName || '-' }} | <strong>Account:</strong> {{ invoice.seller.bankAccount || '-' }} | <strong>Branch:</strong> {{ invoice.seller.bankBranchCode || '-' }}</p>
      </footer>
    </article>
  </section>
</template>
