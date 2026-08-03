import { useState } from 'react';
import { useSession } from '../context/SessionContext';
import { useToast } from '../context/ToastContext';
import { validateForm, required, validEmail, validPhone } from '../utils/validators';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Table } from '../components/ui/Table';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { SkeletonRows } from '../components/ui/Skeleton';

const INITIAL_FORM = { name: '', email: '', phone_number: '' };

const VALIDATION_RULES = {
  name: [(v) => required(v, 'Name')],
  email: [(v) => required(v, 'Email'), validEmail],
  phone_number: [(v) => required(v, 'Phone number'), validPhone],
};

export default function CustomersPage() {
  const { users, currentUserId, setCurrentUserId, isOwned, registerCustomer, deleteCustomer, loadingUsers } =
    useSession();
  const pushToast = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  function closeModal() {
    setModalOpen(false);
    setForm(INITIAL_FORM);
    setErrors({});
    setFormError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validateForm(form, VALIDATION_RULES);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    setFormError('');
    try {
      const { user } = await registerCustomer(form);
      pushToast({ title: 'Customer registered', message: `${user.name} was added successfully.`, variant: 'success' });
      closeModal();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCustomer(deleteTarget._id);
      pushToast({ title: 'Customer deleted', message: `${deleteTarget.name} was removed.`, variant: 'success' });
      setDeleteTarget(null);
    } catch (err) {
      pushToast({ title: 'Delete failed', message: err.message, variant: 'error' });
    } finally {
      setDeleting(false);
    }
  }

  const columns = [
    {
      key: 'name',
      header: 'Name',
      render: (row) => (
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-medium text-slate-600">
            {row.name.charAt(0).toUpperCase()}
          </span>
          <span className="font-medium text-slate-900">{row.name}</span>
        </div>
      ),
    },
    { key: 'email', header: 'Email' },
    { key: 'phone_number', header: 'Phone' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (row._id === currentUserId ? <Badge status="AVAILABLE">Active</Badge> : null),
    },
    {
      key: 'action',
      header: '',
      render: (row) => {
        if (!isOwned(row._id)) return null;
        return (
          <div className="flex items-center justify-end gap-1.5">
            {row._id === currentUserId ? (
              <Button variant="secondary" size="sm" disabled>
                Active
              </Button>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => setCurrentUserId(row._id)}>
                Set active
              </Button>
            )}
            <Button
              variant="danger"
              size="sm"
              onClick={() => setDeleteTarget(row)}
              aria-label={`Delete ${row.name}`}
            >
              Delete
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Customers</h1>
          <p className="text-sm text-slate-500">
            Register customers and choose one to act as while placing orders.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>+ New customer</Button>
      </div>

      <Card bodyClassName="p-0">
        {loadingUsers ? (
          <div className="p-5">
            <SkeletonRows count={4} />
          </div>
        ) : users.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No customers yet"
              description="Register your first customer to start placing orders."
              action={<Button onClick={() => setModalOpen(true)}>+ New customer</Button>}
            />
          </div>
        ) : (
          <div className="p-2">
            <Table columns={columns} rows={users} getRowKey={(row) => row._id} />
          </div>
        )}
      </Card>

      <Modal open={modalOpen} onClose={closeModal} title="Register customer" description="Creates a user and emits a user.registered event.">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="Full name"
            name="name"
            required
            placeholder="Jane Doe"
            value={form.name}
            error={errors.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
          <Input
            label="Email"
            name="email"
            type="email"
            required
            placeholder="jane@example.com"
            value={form.email}
            error={errors.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          />
          <Input
            label="Phone number"
            name="phone_number"
            required
            placeholder="+919876543210"
            value={form.phone_number}
            error={errors.phone_number}
            onChange={(e) => setForm((f) => ({ ...f, phone_number: e.target.value }))}
          />
          {formError && <p role="alert" className="text-sm text-red-600">{formError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Register customer
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete customer"
        description={deleteTarget ? `This permanently removes ${deleteTarget.name} and cannot be undone.` : ''}
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            loading={deleting}
            onClick={handleDelete}
          >
            Delete customer
          </Button>
        </div>
      </Modal>
    </div>
  );
}
