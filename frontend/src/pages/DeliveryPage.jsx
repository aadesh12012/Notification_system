import { useState } from 'react';
import { useSession } from '../context/SessionContext';
import { useToast } from '../context/ToastContext';
import { useAgents } from '../hooks/useAgents';
import { useOrders } from '../hooks/useOrders';
import { api } from '../services/api';
import { required, validPhone } from '../utils/validators';
import { truncateId, formatStatusLabel } from '../utils/format';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Table } from '../components/ui/Table';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { SkeletonRows } from '../components/ui/Skeleton';

const emptyAgentForm = () => ({ name: '', phone_number: '', vehicle_number: '' });

export default function DeliveryPage() {
  const { currentUserId, currentUser } = useSession();
  const pushToast = useToast();
  const { agents, loading: agentsLoading, registerAgent, assignAgent, refresh: refreshAgents } = useAgents();
  const { orders } = useOrders(currentUserId);

  const [modalOpen, setModalOpen] = useState(false);
  const [agentForm, setAgentForm] = useState(emptyAgentForm());
  const [agentErrors, setAgentErrors] = useState({});
  const [agentFormError, setAgentFormError] = useState('');
  const [registering, setRegistering] = useState(false);

  const [assignForm, setAssignForm] = useState({ order_id: '', agent_id: '' });
  const [assigning, setAssigning] = useState(false);
  const [assignError, setAssignError] = useState('');
  const [activeDelivery, setActiveDelivery] = useState(null);
  const [trackingBusy, setTrackingBusy] = useState(false);

  function closeAgentModal() {
    setModalOpen(false);
    setAgentForm(emptyAgentForm());
    setAgentErrors({});
    setAgentFormError('');
  }

  async function handleRegisterAgent(e) {
    e.preventDefault();
    const nextErrors = {};
    const nameErr = required(agentForm.name, 'Name');
    if (nameErr) nextErrors.name = nameErr;
    const phoneErr = required(agentForm.phone_number, 'Phone number') || validPhone(agentForm.phone_number);
    if (phoneErr) nextErrors.phone_number = phoneErr;
    setAgentErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setRegistering(true);
    setAgentFormError('');
    try {
      const agent = await registerAgent(agentForm);
      pushToast({ title: 'Agent registered', message: `${agent.name} is now available.`, variant: 'success' });
      closeAgentModal();
    } catch (err) {
      setAgentFormError(err.message);
    } finally {
      setRegistering(false);
    }
  }

  async function handleAssign(e) {
    e.preventDefault();
    setAssignError('');
    if (!assignForm.order_id || !assignForm.agent_id) {
      setAssignError('Select both an order and an agent.');
      return;
    }
    setAssigning(true);
    try {
      const delivery = await assignAgent({
        order_id: assignForm.order_id,
        user_id: currentUserId,
        agent_id: assignForm.agent_id,
      });
      pushToast({ title: 'Agent assigned', message: `${delivery.agent_name} will deliver this order.`, variant: 'success' });
      setActiveDelivery(delivery);
      setAssignForm({ order_id: '', agent_id: '' });
    } catch (err) {
      setAssignError(err.message);
    } finally {
      setAssigning(false);
    }
  }

  async function simulateMovement() {
    if (!activeDelivery) return;
    setTrackingBusy(true);
    const lat = 12.9716 + (Math.random() - 0.5) * 0.05;
    const lng = 77.5946 + (Math.random() - 0.5) * 0.05;
    try {
      const { delivery } = await api.updateAgentLocation(activeDelivery.order_id, lat, lng);
      setActiveDelivery(delivery);
      pushToast({ title: 'Location broadcast', message: `Agent moved to (${lat.toFixed(4)}, ${lng.toFixed(4)}).` });
    } catch (err) {
      pushToast({ title: 'Location update failed', message: err.message, variant: 'error' });
    } finally {
      setTrackingBusy(false);
    }
  }

  async function completeDelivery() {
    if (!activeDelivery) return;
    setTrackingBusy(true);
    try {
      const { delivery } = await api.markDelivered(activeDelivery.order_id);
      setActiveDelivery(delivery);
      pushToast({ title: 'Delivered', message: 'Order marked as delivered.', variant: 'success' });
      refreshAgents();
    } catch (err) {
      pushToast({ title: 'Failed', message: err.message, variant: 'error' });
    } finally {
      setTrackingBusy(false);
    }
  }

  const agentColumns = [
    { key: 'name', header: 'Name', render: (a) => <span className="font-medium text-slate-900">{a.name}</span> },
    { key: 'vehicle_number', header: 'Vehicle', render: (a) => a.vehicle_number || '—' },
    {
      key: 'is_available',
      header: 'Status',
      render: (a) => <Badge status={a.is_available ? 'AVAILABLE' : 'BUSY'}>{a.is_available ? 'Available' : 'Busy'}</Badge>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Delivery</h1>
          <p className="text-sm text-slate-500">Manage delivery agents and track active deliveries.</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>+ New agent</Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Delivery agents" description={`${agents.length} registered`} bodyClassName="p-0">
          {agentsLoading ? (
            <div className="p-5">
              <SkeletonRows count={3} />
            </div>
          ) : agents.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No agents yet"
                description="Register a delivery agent so orders can be assigned to them."
                action={<Button onClick={() => setModalOpen(true)}>+ New agent</Button>}
              />
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto p-2">
              <Table columns={agentColumns} rows={agents} getRowKey={(row) => row._id} />
            </div>
          )}
        </Card>

        <Card title="Assign & track delivery" description={currentUser ? `Acting as ${currentUser.name}` : 'Select a customer first'}>
          {!currentUserId ? (
            <EmptyState title="No active customer" description="Choose a customer on the Customers page to assign deliveries for their orders." />
          ) : (
            <form onSubmit={handleAssign} noValidate className="space-y-4">
              <Select
                label="Order"
                required
                value={assignForm.order_id}
                onChange={(e) => setAssignForm((f) => ({ ...f, order_id: e.target.value }))}
              >
                <option value="">Select order…</option>
                {orders.map((o) => (
                  <option key={o._id} value={o._id}>
                    {o.restaurant_name} · {formatStatusLabel(o.status)} · {truncateId(o._id)}
                  </option>
                ))}
              </Select>
              <Select
                label="Agent"
                required
                value={assignForm.agent_id}
                onChange={(e) => setAssignForm((f) => ({ ...f, agent_id: e.target.value }))}
              >
                <option value="">Select agent…</option>
                {agents
                  .filter((a) => a.is_available)
                  .map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.name}
                    </option>
                  ))}
              </Select>
              {assignError && <p role="alert" className="text-sm text-red-600">{assignError}</p>}
              <Button type="submit" loading={assigning}>
                Assign agent
              </Button>
            </form>
          )}

          {activeDelivery && (
            <div className="mt-5 rounded-lg border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-900">{activeDelivery.agent_name}</p>
                <Badge status={activeDelivery.status} />
              </div>
              <p className="mt-1 text-xs text-slate-500">Order {truncateId(activeDelivery.order_id)}</p>
              {activeDelivery.last_location?.lat && (
                <p className="mt-1 text-xs text-slate-500">
                  Last seen at {activeDelivery.last_location.lat.toFixed(4)}, {activeDelivery.last_location.lng.toFixed(4)}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  loading={trackingBusy}
                  disabled={activeDelivery.status === 'DELIVERED'}
                  onClick={simulateMovement}
                >
                  Simulate movement
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  loading={trackingBusy}
                  disabled={activeDelivery.status === 'DELIVERED'}
                  onClick={completeDelivery}
                >
                  Mark delivered
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>

      <Modal open={modalOpen} onClose={closeAgentModal} title="Register delivery agent">
        <form onSubmit={handleRegisterAgent} noValidate className="space-y-4">
          <Input
            label="Name"
            name="name"
            required
            placeholder="Alex Rider"
            value={agentForm.name}
            error={agentErrors.name}
            onChange={(e) => setAgentForm((f) => ({ ...f, name: e.target.value }))}
          />
          <Input
            label="Phone number"
            name="phone_number"
            required
            placeholder="+919876500000"
            value={agentForm.phone_number}
            error={agentErrors.phone_number}
            onChange={(e) => setAgentForm((f) => ({ ...f, phone_number: e.target.value }))}
          />
          <Input
            label="Vehicle number"
            name="vehicle_number"
            placeholder="KA-01-AB-1234"
            value={agentForm.vehicle_number}
            onChange={(e) => setAgentForm((f) => ({ ...f, vehicle_number: e.target.value }))}
          />
          {agentFormError && <p role="alert" className="text-sm text-red-600">{agentFormError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={closeAgentModal}>
              Cancel
            </Button>
            <Button type="submit" loading={registering}>
              Register agent
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
