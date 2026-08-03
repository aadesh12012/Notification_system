/**
 * Small, dependency-free formatting helpers shared across pages.
 */

export function formatCurrency(amount) {
  const value = Number(amount) || 0;
  return value.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

export function formatStatusLabel(status) {
  if (!status) return '';
  return status.replaceAll('_', ' ').toLowerCase();
}

export function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function truncateId(id, length = 8) {
  if (!id) return '';
  return id.slice(0, length);
}
