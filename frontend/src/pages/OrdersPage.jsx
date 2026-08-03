import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import { useToast } from '../context/ToastContext';
import { useOrders } from '../hooks/useOrders';
import { formatCurrency, formatStatusLabel, truncateId } from '../utils/format';
import { required, positiveNumber } from '../utils/validators';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Table } from '../components/ui/Table';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { SkeletonRows } from '../components/ui/Skeleton';

const NEXT_STATUS = {
  PLACED: 'CONFIRMED',
  CONFIRMED: 'PREPARING',
  PREPARING: 'READY_FOR_PICKUP',
  READY_FOR_PICKUP: 'OUT_FOR_DELIVERY',
  OUT_FOR_DELIVERY: 'DELIVERED',
};

const emptyItem = () => ({ item_name: '', quantity: 1, price: '' });
const emptyForm = () => ({ restaurant_name: '', delivery_address: '', items: [emptyItem()] });

export default function OrdersPage() {
  const { currentUserId, currentUser } = useSession();
  const pushToast = useToast();
  const { orders, loading, placeOrder, advanceStatus } = useOrders(currentUserId);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [advancingId, setAdvancingId] = useState(null);

  function closeModal() {
    setModalOpen(false);
    setForm(emptyForm());
    setErrors({});
    setFormError('');
  }

  function updateItem(idx, key, value) {
    setForm((f) => {
      const items = [...f.items];
      items[idx] = { ...items[idx], [key]: value };
      return { ...f, items };
    });
  }

  function addItem() {
    setForm((f) => ({ ...f, items: [...f.items, emptyItem()] }));
  }

  function removeItem(idx) {
    setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }));
  }

  function validate() {
    const nextErrors = {};
    const restaurantError = required(form.restaurant_name, 'Restaurant name');
    if (restaurantError) nextErrors.restaurant_name = restaurantError;
    const addressError = required(form.delivery_address, 'Delivery address');
    if (addressError) nextErrors.delivery_address = addressError;

    const itemErrors = form.items.map((item) => {
      const err = {};
      const nameErr = required(item.item_name, 'Item name');
      if (nameErr) err.item_name = nameErr;
      const qtyErr = positiveNumber(item.quantity, 'Quantity');
      if (qtyErr) err.quantity = qtyErr;
      const priceErr = positiveNumber(item.price, 'Price');
      if (priceErr) err.price = priceErr;
      return err;
    });
    if (itemErrors.some((e) => Object.keys(e).length > 0)) nextErrors.items = itemErrors;

    return nextErrors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    setFormError('');
    try {
      const payload = {
        user_id: currentUserId,
        restaurant_name: form.restaurant_name,
        delivery_address: form.delivery_address,
        items: form.items.map((it) => ({ ...it, quantity: Number(it.quantity), price: Number(it.price) })),
      };
      const order = await placeOrder(payload);
      pushToast({
        title: 'Order placed',
        message: `Order at ${order.restaurant_name} placed for ${formatCurrency(order.total_amount)}.`,
        variant: 'success',
      });
      closeModal();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAdvance(order) {
    const next = NEXT_STATUS[order.status];
    if (!next) return;
    setAdvancingId(order._id);
    try {
      await advanceStatus(order._id, next);
      pushToast({ title: 'Status updated', message: `Order is now ${formatStatusLabel(next)}.`, variant: 'success' });
    } catch (err) {
      pushToast({ title: 'Update failed', message: err.message, variant: 'error' });
    } finally {
      setAdvancingId(null);
    }
  }

  const columns = [
    { key: 'restaurant_name', header: 'Restaurant', render: (o) => <span className="font-medium text-slate-900">{o.restaurant_name}</span> },
    { key: 'total_amount', header: 'Total', render: (o) => formatCurrency(o.total_amount) },
    { key: 'status', header: 'Status', render: (o) => <Badge status={o.status} /> },
    { key: 'id', header: 'Order ID', render: (o) => <span className="text-xs text-slate-400">{truncateId(o._id)}</span> },
    {
      key: 'action',
      header: '',
      render: (o) =>
        NEXT_STATUS[o.status] ? (
          <Button size="sm" variant="secondary" loading={advancingId === o._id} onClick={() => handleAdvance(o)}>
            Advance to {formatStatusLabel(NEXT_STATUS[o.status])}
          </Button>
        ) : (
          <span className="text-xs text-slate-400">No further action</span>
        ),
    },
  ];

  if (!currentUserId) {
    return (
      <div className="space-y-6">
        <h1 className="text-xl font-semibold text-slate-900">Orders</h1>
        <Card>
          <EmptyState
            title="No active customer selected"
            description="Choose a customer to view and place orders on their behalf."
            action={
              <Link
                to="/customers"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-colors duration-200 hover:bg-brand-700"
              >
                Go to customers
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Orders</h1>
          <p className="text-sm text-slate-500">Ordering as {currentUser?.name}.</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>+ New order</Button>
      </div>

      <Card bodyClassName="p-0">
        {loading ? (
          <div className="p-5">
            <SkeletonRows count={4} />
          </div>
        ) : orders.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No orders yet"
              description="Place an order to see it tracked here in real time."
              action={<Button onClick={() => setModalOpen(true)}>+ New order</Button>}
            />
          </div>
        ) : (
          <div className="p-2">
            <Table columns={columns} rows={orders} getRowKey={(row) => row._id} />
          </div>
        )}
      </Card>

      <Modal open={modalOpen} onClose={closeModal} title="Place an order" description={`Ordering as ${currentUser?.name}`} className="max-w-lg">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="Restaurant name"
            name="restaurant_name"
            required
            placeholder="Sushi Palace"
            value={form.restaurant_name}
            error={errors.restaurant_name}
            onChange={(e) => setForm((f) => ({ ...f, restaurant_name: e.target.value }))}
          />
          <Input
            label="Delivery address"
            name="delivery_address"
            required
            placeholder="221B Baker Street"
            value={form.delivery_address}
            error={errors.delivery_address}
            onChange={(e) => setForm((f) => ({ ...f, delivery_address: e.target.value }))}
          />

          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-slate-700">Items</legend>
            <div className="space-y-3">
              {form.items.map((item, idx) => {
                const itemError = errors.items?.[idx] || {};
                return (
                  <div key={idx} className="rounded-lg border border-slate-200 p-3">
                    <div className="flex items-start gap-2">
                      <div className="flex-1 space-y-2">
                        <Input
                          aria-label={`Item ${idx + 1} name`}
                          placeholder="Item name"
                          value={item.item_name}
                          error={itemError.item_name}
                          onChange={(e) => updateItem(idx, 'item_name', e.target.value)}
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <Input
                            aria-label={`Item ${idx + 1} quantity`}
                            type="number"
                            min="1"
                            placeholder="Qty"
                            value={item.quantity}
                            error={itemError.quantity}
                            onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                          />
                          <Input
                            aria-label={`Item ${idx + 1} price`}
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="Price"
                            value={item.price}
                            error={itemError.price}
                            onChange={(e) => updateItem(idx, 'price', e.target.value)}
                          />
                        </div>
                      </div>
                      {form.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeItem(idx)}
                          aria-label={`Remove item ${idx + 1}`}
                          className="mt-1 rounded-md p-1.5 text-slate-400 transition-colors duration-200 hover:bg-slate-100 hover:text-red-500"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <Button type="button" variant="secondary" size="sm" onClick={addItem} className="mt-3 w-full">
              + Add item
            </Button>
          </fieldset>

          {formError && <p role="alert" className="text-sm text-red-600">{formError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Place order
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
