import { defineStore } from 'pinia'
import { buildInvoiceNumber, calculateTotals } from '../utils/invoice'
import { loadState, saveState } from '../utils/storage'

function uuid() {
  if (crypto?.randomUUID) return crypto.randomUUID()
  return Math.random().toString(36).slice(2)
}

function deepCopy(value) {
  return JSON.parse(JSON.stringify(value))
}

function currentYearFromDate(dateString) {
  const date = dateString ? new Date(dateString) : new Date()
  return String(date.getFullYear())
}

function blankClient() {
  return {
    id: '',
    name: '',
    contactPerson: '',
    registrationNumber: '',
    vatNumber: '',
    email: '',
    phone: '',
    address: '',
  }
}

function blankItem() {
  return {
    id: uuid(),
    description: '',
    quantity: 1,
    unitPrice: 0,
    taxable: true,
  }
}

function blankInvoice(state) {
  const invoiceDate = new Date().toISOString().slice(0, 10)
  return {
    id: '',
    invoiceNumber: state.nextInvoiceNumber(invoiceDate),
    invoiceDate,
    dueDate: '',
    status: 'Draft',
    paymentTerms: 'Pay within 30 days',
    notes: '',
    seller: deepCopy(state.sellerProfile),
    client: blankClient(),
    clientId: '',
    items: [blankItem()],
    createdAt: '',
    updatedAt: '',
  }
}

export const useInvoiceStore = defineStore('invoiceStore', {
  state: () => ({
    ...loadState(),
  }),
  getters: {
    sortedClients(state) {
      return [...state.clients].sort((a, b) => a.name.localeCompare(b.name))
    },
    sortedInvoices(state) {
      return [...state.invoices].sort((a, b) => (b.invoiceDate || '').localeCompare(a.invoiceDate || ''))
    },
  },
  actions: {
    persist() {
      saveState({
        sequenceByYear: this.sequenceByYear,
        clients: this.clients,
        invoices: this.invoices,
        sellerProfile: this.sellerProfile,
      })
    },
    nextInvoiceNumber(dateString) {
      const year = currentYearFromDate(dateString)
      const next = (this.sequenceByYear[year] || 0) + 1
      this.sequenceByYear[year] = next
      this.persist()
      return buildInvoiceNumber(next, dateString)
    },
    buildDraftInvoice() {
      return blankInvoice(this)
    },
    upsertClient(client) {
      const payload = {
        ...blankClient(),
        ...client,
      }

      if (!payload.id) payload.id = uuid()

      const idx = this.clients.findIndex((entry) => entry.id === payload.id)
      if (idx >= 0) this.clients[idx] = payload
      else this.clients.push(payload)

      this.persist()
      return payload
    },
    deleteClient(clientId) {
      this.clients = this.clients.filter((client) => client.id !== clientId)
      this.persist()
    },
    getClient(clientId) {
      return this.clients.find((client) => client.id === clientId)
    },
    upsertInvoice(invoice) {
      const payload = deepCopy(invoice)
      if (!payload.id) payload.id = uuid()

      const nowIso = new Date().toISOString()
      payload.updatedAt = nowIso
      if (!payload.createdAt) payload.createdAt = nowIso

      payload.totals = calculateTotals(payload.items)

      const idx = this.invoices.findIndex((entry) => entry.id === payload.id)
      if (idx >= 0) this.invoices[idx] = payload
      else this.invoices.push(payload)

      this.persist()
      return payload
    },
    deleteInvoice(invoiceId) {
      this.invoices = this.invoices.filter((invoice) => invoice.id !== invoiceId)
      this.persist()
    },
    getInvoice(invoiceId) {
      return this.invoices.find((invoice) => invoice.id === invoiceId)
    },
    applyClientToInvoice(invoice, clientId) {
      const client = this.getClient(clientId)
      if (!client) return

      invoice.client = {
        id: client.id,
        name: client.name,
        contactPerson: client.contactPerson,
        registrationNumber: client.registrationNumber,
        vatNumber: client.vatNumber,
        email: client.email,
        phone: client.phone,
        address: client.address,
      }
      invoice.clientId = client.id
    },
    addItem(invoice) {
      invoice.items.push(blankItem())
    },
    removeItem(invoice, itemId) {
      if (invoice.items.length === 1) return
      invoice.items = invoice.items.filter((item) => item.id !== itemId)
    },
    updateSellerProfileFromInvoice(invoice) {
      this.sellerProfile = {
        ...this.sellerProfile,
        ...invoice.seller,
      }
      this.persist()
    },
  },
})
