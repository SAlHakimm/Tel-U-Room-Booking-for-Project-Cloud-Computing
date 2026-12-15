const LABEL = {
  pending: ['w', 'Pending'],
  approved: ['ok', 'Approved'],
  rejected: ['bad', 'Rejected'],
  cancelled: ['mut', 'Cancelled'],
  available: ['ok', 'Available'],
  maintenance: ['w', 'Maintenance'],
}

export default function StatusTag({ value }) {
  const [tone, label] = LABEL[value] || ['mut', value]
  return <span className={`tag ${tone}`}>{label}</span>
}
