const VAT_RATE = 0.15

function toMoney(value) {
  const parsed = Number(value) || 0
  return Math.round((parsed + Number.EPSILON) * 100) / 100
}

export function calculateLineTotal(item) {
  const quantity = Number(item.quantity) || 0
  const unitPrice = Number(item.unitPrice) || 0
  return toMoney(quantity * unitPrice)
}

export function calculateTotals(items) {
  let subtotal = 0
  let taxableSubtotal = 0

  for (const item of items) {
    const lineTotal = calculateLineTotal(item)
    subtotal += lineTotal
    if (item.taxable) {
      taxableSubtotal += lineTotal
    }
  }

  subtotal = toMoney(subtotal)
  taxableSubtotal = toMoney(taxableSubtotal)

  const vatTotal = toMoney(taxableSubtotal * VAT_RATE)
  const grandTotal = toMoney(subtotal + vatTotal)

  return {
    subtotal,
    taxableSubtotal,
    vatRate: VAT_RATE,
    vatTotal,
    grandTotal,
  }
}

export function formatCurrency(value) {
  return new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
  }).format(Number(value) || 0)
}

export function buildInvoiceNumber(nextSequence, issueDate) {
  const date = issueDate ? new Date(issueDate) : new Date()
  const year = date.getFullYear()
  const padded = String(nextSequence).padStart(5, '0')
  return `INV-${year}-${padded}`
}

export function getValidationErrors(invoice) {
  const errors = []

  if (!invoice.seller.businessName?.trim()) errors.push('Seller business name is required.')
  if (!invoice.seller.address?.trim()) errors.push('Seller physical address is required.')
  if (!invoice.invoiceDate) errors.push('Invoice date is required.')
  if (!invoice.invoiceNumber?.trim()) errors.push('Invoice number is required.')
  if (!invoice.client.name?.trim()) errors.push('Client name is required.')
  if (!invoice.client.address?.trim()) errors.push('Client address is required.')

  if (!invoice.items.length) {
    errors.push('At least one line item is required.')
  }

  invoice.items.forEach((item, idx) => {
    if (!item.description?.trim()) errors.push(`Line ${idx + 1}: description is required.`)
    if (!(Number(item.quantity) > 0)) errors.push(`Line ${idx + 1}: quantity must be greater than 0.`)
    if (!(Number(item.unitPrice) >= 0)) errors.push(`Line ${idx + 1}: unit price must be 0 or more.`)
  })

  return errors
}
