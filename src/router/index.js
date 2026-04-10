import { createRouter, createWebHistory } from 'vue-router'
import InvoiceEditorView from '../views/InvoiceEditorView.vue'
import ClientsView from '../views/ClientsView.vue'
import HistoryView from '../views/HistoryView.vue'

const routes = [
  {
    path: '/',
    redirect: '/invoices/new',
  },
  {
    path: '/invoices/new',
    name: 'invoice-new',
    component: InvoiceEditorView,
  },
  {
    path: '/invoices/:id',
    name: 'invoice-edit',
    component: InvoiceEditorView,
    props: true,
  },
  {
    path: '/clients',
    name: 'clients',
    component: ClientsView,
  },
  {
    path: '/history',
    name: 'history',
    component: HistoryView,
  },
]

export const router = createRouter({
  history: createWebHistory(),
  routes,
})
