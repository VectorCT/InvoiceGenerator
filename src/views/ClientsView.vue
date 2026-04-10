<script setup>
import { reactive, ref } from 'vue'
import { useInvoiceStore } from '../stores/invoiceStore'

const store = useInvoiceStore()

const editingId = ref('')
const form = reactive({
  id: '',
  name: '',
  contactPerson: '',
  registrationNumber: '',
  vatNumber: '',
  email: '',
  phone: '',
  address: '',
})

function resetForm() {
  Object.assign(form, {
    id: '',
    name: '',
    contactPerson: '',
    registrationNumber: '',
    vatNumber: '',
    email: '',
    phone: '',
    address: '',
  })
  editingId.value = ''
}

function editClient(client) {
  Object.assign(form, client)
  editingId.value = client.id
}

function submitClient() {
  if (!form.name.trim()) return
  store.upsertClient(form)
  resetForm()
}

function removeClient(clientId) {
  store.deleteClient(clientId)
  if (editingId.value === clientId) {
    resetForm()
  }
}
</script>

<template>
  <section class="layout-grid one-col-layout">
    <article class="panel form-panel">
      <div class="panel-head">
        <h2>Client Management</h2>
        <p>Save client billing profiles to reuse in invoices.</p>
      </div>

      <div class="field-grid two-col">
        <label>Client Name * <input v-model="form.name" type="text" /></label>
        <label>Contact Person <input v-model="form.contactPerson" type="text" /></label>
        <label>Registration Number <input v-model="form.registrationNumber" type="text" /></label>
        <label>VAT Number <input v-model="form.vatNumber" type="text" /></label>
        <label>Email <input v-model="form.email" type="email" /></label>
        <label>Phone <input v-model="form.phone" type="text" /></label>
        <label class="span-2">Address <textarea v-model="form.address" rows="3" /></label>
      </div>

      <div class="action-row">
        <button type="button" class="accent" @click="submitClient">{{ editingId ? 'Update Client' : 'Save Client' }}</button>
        <button type="button" class="ghost" @click="resetForm">Clear</button>
      </div>
    </article>

    <article class="panel">
      <div class="panel-head">
        <h2>Saved Clients</h2>
        <p>{{ store.sortedClients.length }} clients stored locally.</p>
      </div>

      <div v-if="!store.sortedClients.length" class="empty-state">No clients saved yet.</div>

      <div v-else class="card-list">
        <article class="client-card" v-for="client in store.sortedClients" :key="client.id">
          <div>
            <h3>{{ client.name }}</h3>
            <p>{{ client.contactPerson }}</p>
            <p>{{ client.address }}</p>
            <p>VAT: {{ client.vatNumber || 'N/A' }}</p>
          </div>
          <div class="inline-row">
            <button type="button" class="ghost" @click="editClient(client)">Edit</button>
            <button type="button" class="danger" @click="removeClient(client.id)">Delete</button>
          </div>
        </article>
      </div>
    </article>
  </section>
</template>
