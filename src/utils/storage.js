const STORAGE_KEY = 'za-invoice-generator-v1'

const seededSellerProfile = {
  businessName: 'HARDWARE ONLINE STORE',
  registrationNumber: '',
  vatNumber: '',
  email: 'calvintshabalala9@gmail.com',
  phone: '076 635 4303',
  address: 'South Africa',
  bankName: 'Capitec',
  bankAccount: '2227944028',
  bankBranchCode: '470010',
}

const seededClients = [
  {
    id: 'client-mathiss-consulting-pty-ltd',
    name: 'MATHISS Consulting (Pty) Ltd',
    contactPerson: '',
    registrationNumber: '2019/066912/07',
    vatNumber: '',
    email: 'info@mathissconsulting.co.za',
    phone: '082 790 9543',
    address: '13384 Jika Street Extension 11, Vosloorus, Boksburg, 1475',
  },
]

const defaultState = {
  sequenceByYear: {},
  clients: seededClients,
  invoices: [],
  sellerProfile: seededSellerProfile,
}

function ensureSellerDefaults(sellerProfile) {
  const merged = {
    ...seededSellerProfile,
    ...(sellerProfile || {}),
  }

  const requiredSeededFields = [
    'businessName',
    'email',
    'phone',
    'bankName',
    'bankAccount',
    'bankBranchCode',
  ]

  for (const field of requiredSeededFields) {
    if (!String(merged[field] || '').trim()) {
      merged[field] = seededSellerProfile[field]
    }
  }

  return merged
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return structuredClone(defaultState)

    const parsed = JSON.parse(raw)

    const clients = Array.isArray(parsed.clients) && parsed.clients.length
      ? parsed.clients
      : seededClients

    const mergedSeller = ensureSellerDefaults(parsed.sellerProfile)

    return {
      ...structuredClone(defaultState),
      ...parsed,
      clients,
      sellerProfile: mergedSeller,
    }
  } catch {
    return structuredClone(defaultState)
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}
