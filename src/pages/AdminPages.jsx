import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BarChart3, Boxes, Check, ClipboardList, LogOut, Plus, RefreshCw, Shield, Truck, Users, X } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { formatPrice } from '../components/StoreLayout.jsx';

const adminSections = [
  { id: 'overview', label: 'Sales overview', role: ['analyst'], icon: BarChart3 },
  { id: 'products', label: 'Products', role: ['catalog'], icon: Boxes },
  { id: 'orders', label: 'Orders', role: ['orders'], icon: ClipboardList },
  { id: 'delivery', label: 'Delivery areas', role: ['orders'], icon: Truck },
  { id: 'staff', label: 'Staff accounts', role: ['owner'], icon: Users },
];

function formatRole(role) {
  return {
    owner: 'Store owner',
    catalog: 'Product manager',
    orders: 'Orders manager',
    analyst: 'Sales analyst',
  }[role] || role;
}

export function AdminLoginPage() {
  const { account, accountType, signIn } = useStore();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (account && accountType === 'admin') return <Navigate to="/admin" replace />;
  if (accountType === 'customer') return <Navigate to="/orders" replace />;

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    const form = Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      await signIn('/api/admin/login', form, 'admin');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-page admin-login-page"><section className="auth-card">
    <p className="eyebrow">STORE ADMIN</p><h1>Sign in to manage your store</h1><p className="auth-subtitle">Manage products, orders, delivery areas and staff accounts.</p>
    <form onSubmit={submit}><label>Username or email<input type="text" name="email" autoComplete="username" required /></label><label>Password<input type="password" name="password" autoComplete="current-password" required /></label>{error && <p className="form-error">{error}</p>}<button className="primary-button" disabled={busy}>{busy ? 'Signing in…' : 'Sign in to admin'} <ArrowRight size={15} /></button></form>
    <Link className="auth-back" to="/">Back to the store</Link>
  </section></main>;
}

export function AdminDashboard() {
  const { account, accountType, sessionReady, signOut, api, isDemo, catalogLoading, catalogMessage, loadProducts } = useStore();
  const visibleSections = useMemo(() => adminSections.filter((section) => (
    account?.role === 'owner' || section.role.includes(account?.role)
  )), [account?.role]);
  const [activeSection, setActiveSection] = useState('');

  useEffect(() => {
    if (!activeSection || !visibleSections.some((section) => section.id === activeSection)) {
      setActiveSection(visibleSections[0]?.id || '');
    }
  }, [activeSection, visibleSections]);

  if (!sessionReady) return <main className="empty-page"><p>Checking your admin session…</p></main>;
  if (accountType !== 'admin' || !account) return <Navigate to="/admin/login" replace />;
  const ActiveIcon = visibleSections.find((section) => section.id === activeSection)?.icon || BarChart3;

  return <main className="admin-dashboard">
    <aside className="admin-sidebar">
      <Link to="/" className="admin-brand"><span className="brand-mark">AC</span><span>AC STORE<small>STORE ADMIN</small></span></Link>
      <div className="admin-profile"><div className="admin-avatar">{account.name.slice(0, 1).toUpperCase()}</div><div><strong>{account.name}</strong><span>{formatRole(account.role)}</span></div></div>
      <nav aria-label="Admin sections">{visibleSections.map((section) => { const Icon = section.icon; return <button className={section.id === activeSection ? 'active' : ''} key={section.id} onClick={() => setActiveSection(section.id)}><Icon size={17} />{section.label}</button>; })}</nav>
      <button className="admin-signout" onClick={signOut}><LogOut size={16} /> Sign out</button>
    </aside>
    <section className="admin-main">
      <div className="admin-topbar"><div><p className="eyebrow">STORE ADMIN · {formatRole(account.role)}</p><h1>{visibleSections.find((section) => section.id === activeSection)?.label || 'Store dashboard'}</h1></div><div className="admin-top-actions"><Link to="/" className="text-link">View store <ArrowRight size={14} /></Link><span className="admin-role-chip"><Shield size={14} /> {formatRole(account.role)}</span></div></div>
      <div className="admin-workspace">{catalogLoading
        ? <section className="admin-card"><h2>Connecting to the live catalog…</h2><p className="muted-copy">Admin tools are loading the MySQL-backed store data.</p></section>
        : isDemo
          ? <section className="admin-card"><h2>Live admin tools are unavailable</h2><p className="form-error">{catalogMessage || 'The MySQL-backed catalog is not connected.'}</p><p className="muted-copy">Connect the database and retry. Demo products cannot be edited or used to manage real orders.</p><button className="refresh-button" type="button" onClick={loadProducts}><RefreshCw size={15} /> Retry database connection</button></section>
          : <>{activeSection === 'overview' && <AnalyticsPanel api={api} />} {activeSection === 'products' && <ProductsPanel />} {activeSection === 'orders' && <OrdersPanel />} {activeSection === 'delivery' && <DeliveryPanel />} {activeSection === 'staff' && <StaffPanel />}</>}
      </div>
    </section>
  </main>;
}

function AnalyticsPanel({ api }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api('/api/admin/analytics').then((result) => {
      if (active) setData(result);
    }).catch((requestError) => {
      if (active) setError(requestError.message);
    });
    return () => { active = false; };
  }, [api]);
  if (error) return <p className="form-error">{error}</p>;
  if (!data) return <p>Loading store analytics…</p>;

  const maximum = Math.max(1, ...data.dailySales.map((item) => Number(item.sales)));
  return <>
    <div className="metric-grid">
      <Metric label="Sales" value={formatPrice(data.paidRevenue)} detail="Orders paid" icon={BarChart3} />
      <Metric label="Orders" value={data.orderCount} detail={`${data.openOrders} need attention`} icon={ClipboardList} />
      <Metric label="Customers" value={data.customerCount} detail="Customer accounts" icon={Users} />
      <Metric label="Low stock" value={data.lowStockCount} detail="5 or fewer left" icon={Boxes} alert={data.lowStockCount > 0} />
    </div>
    <div className="analytics-grid">
      <section className="admin-card"><div className="admin-card-heading"><div><h2>Sales in the last 7 days</h2><p>Only paid orders are included.</p></div><RefreshCw size={17} /></div><div className="sales-chart">{data.dailySales.length ? data.dailySales.map((day) => <div className="chart-column" key={day.date}><span>{formatPrice(day.sales)}</span><i style={{ height: `${Math.max(4, Number(day.sales) / maximum * 100)}%` }} /><small>{new Date(day.date).toLocaleDateString('en-RW', { weekday: 'short' })}</small></div>) : <p>No paid orders in the last 7 days.</p>}</div></section>
      <section className="admin-card"><div className="admin-card-heading"><div><h2>Sales by category</h2><p>From paid orders.</p></div><BarChart3 size={17} /></div>{data.salesByCategory.length ? data.salesByCategory.map((item) => <div className="category-sales" key={item.category}><span>{item.category}</span><strong>{formatPrice(item.sales)}</strong></div>) : <p className="muted-copy">Sales will appear here after an order is paid.</p>}</section>
    </div>
    <section className="admin-card low-stock-card"><div className="admin-card-heading"><div><h2>Products running low</h2><p>Restock these products soon.</p></div><Boxes size={17} /></div>{data.lowStockProducts.length ? data.lowStockProducts.map((item) => <div className="low-stock-row" key={item.id}><span>{item.name}</span><span>{item.category}</span><b className={item.stock === 0 ? 'stock-zero' : ''}>{item.stock} left</b></div>) : <p className="muted-copy">All products have more than five in stock.</p>}</section>
  </>;
}

function Metric({ label, value, detail, icon: Icon, alert }) {
  return <article className={`metric-card ${alert ? 'metric-alert' : ''}`}><span className="metric-icon"><Icon size={18} /></span><small>{label}</small><strong>{value}</strong><span>{detail}</span></article>;
}

function ProductsPanel() {
  const { products, loadProducts, api } = useStore();
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  async function save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    values.price = Number(values.price);
    values.oldPrice = values.oldPrice ? Number(values.oldPrice) : null;
    values.stock = Number(values.stock);
    setBusy(true);
    setError('');
    try {
      const saved = await api(editing ? `/api/products/${editing.id}` : '/api/products', {
        method: editing ? 'PUT' : 'POST',
        body: values,
      });
      if (!await loadProducts()) {
        setError(`${saved.name} was saved, but the live catalog could not be refreshed. Reconnect to MySQL and try again.`);
        return;
      }
      form.reset();
      setEditing(null);
      setNotice(editing ? 'Product changes saved.' : 'Product added to the storefront.');
      window.setTimeout(() => setNotice(''), 2600);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(product) {
    if (!window.confirm(`Remove "${product.name}" from the catalog?`)) return;
    setError('');
    try {
      await api(`/api/products/${product.id}`, { method: 'DELETE' });
      if (!await loadProducts()) {
        setError(`${product.name} was deleted, but the live catalog could not be refreshed. Reconnect to MySQL to continue.`);
      }
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return <>
    <section className="admin-card"><div className="admin-card-heading"><div><h2>{editing ? 'Edit product' : 'Add a product'}</h2><p>Prices are entered in whole Rwandan francs.</p></div>{editing && <button className="cancel-edit" onClick={() => setEditing(null)}>Cancel edit</button>}</div>
      <form className="admin-product-form" key={editing?.id || 'new-product'} onSubmit={save}>
        <label>Product name<input name="name" defaultValue={editing?.name || ''} maxLength="120" required /></label>
        <div className="form-two-col"><label>Department<select name="category" defaultValue={editing?.category || 'Fashion'}><option>Fashion</option><option>Electronics</option></select></label><label>Product type<input name="subCategory" placeholder="Shoes, audio, clothing..." defaultValue={editing?.subCategory || ''} required maxLength="80" /></label></div>
        <div className="form-two-col"><label>Price (RWF)<input type="number" name="price" min="1" step="1" defaultValue={editing?.price || ''} required /></label><label>Previous price (optional)<input type="number" name="oldPrice" min="1" step="1" defaultValue={editing?.oldPrice || ''} /></label></div>
        <div className="form-two-col"><label>Available stock<input type="number" name="stock" min="0" step="1" defaultValue={editing?.stock ?? 0} required /></label><label>Optional label<input name="badge" placeholder="New, popular..." defaultValue={editing?.badge || ''} maxLength="40" /></label></div>
        <label>Product image URL<input name="image" type="url" placeholder="https://..." defaultValue={editing?.image || ''} required /></label>
        <label>Description<textarea name="description" rows="3" defaultValue={editing?.description || ''} required /></label>
        {error && <p className="form-error">{error}</p>}{notice && <p className="form-success">{notice}</p>}
        <button className="primary-button" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save product changes' : 'Add product'} <Plus size={16} /></button>
      </form>
    </section>
    <section className="admin-card"><div className="admin-card-heading"><div><h2>Live catalog</h2><p>{products.length} products · changes appear on the storefront</p></div><Boxes size={17} /></div><div className="admin-product-list">{products.map((product) => <div className="admin-product-row" key={product.id}><img src={product.image} alt="" /><div><strong>{product.name}</strong><small>{product.category} · {formatPrice(product.price)} · {product.stock} in stock</small></div><button onClick={() => { setEditing(product); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button><button className="delete-product" aria-label={`Delete ${product.name}`} onClick={() => remove(product)}><X size={15} /></button></div>)}</div></section>
  </>;
}

function OrdersPanel() {
  const { api } = useStore();
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [notice, setNotice] = useState('');

  async function load() {
    try {
      setOrders(await api('/api/admin/orders'));
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    }
  }
  useEffect(() => { load(); }, [api]);

  async function updateOrder(id, changes) {
    setSavingId(id);
    setError('');
    try {
      const updated = await api(`/api/admin/orders/${id}`, { method: 'PATCH', body: changes });
      setOrders((current) => current.map((order) => order.id === id ? updated : order));
      setNotice(`${updated.orderNumber} updated.`);
      window.setTimeout(() => setNotice(''), 2400);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingId(null);
    }
  }

  return   <section className="admin-card"><div className="admin-card-heading"><div><h2>Customer orders</h2><p>Update payment and delivery progress.</p></div><button className="refresh-button" onClick={load}><RefreshCw size={15} /> Refresh</button></div>{error && <p className="form-error">{error}</p>}{notice && <p className="form-success">{notice}</p>}
    {!orders.length && !error ? <p className="muted-copy">No customer orders yet.</p> : <div className="admin-order-list">{orders.map((order) => <article className="admin-order-card" key={order.id}>
      <div className="admin-order-heading"><div><strong>{order.orderNumber}</strong><span>{new Date(order.createdAt).toLocaleString('en-RW')} · {order.customerName} · {order.phone}</span></div><b>{formatPrice(order.total)}</b></div>
      <div className="admin-order-items">{order.items.map((item, index) => <span key={`${item.productId}-${index}`}>{item.name} × {item.quantity}</span>)}</div>
      <div className="admin-order-meta"><span>{order.deliveryZone} · {order.deliveryAddress}</span><span>{order.paymentMethod === 'mobile_money' ? 'Mobile money' : 'Cash on delivery'}{order.paymentReference ? ` · Ref: ${order.paymentReference}` : ''}</span></div>
      <div className="admin-order-controls"><label>Delivery status<select value={order.status} onChange={(event) => updateOrder(order.id, { status: event.target.value })} disabled={savingId === order.id}><option value="pending_payment">Awaiting payment</option><option value="processing">Preparing order</option><option value="shipped">On the way</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select></label><label>Payment status<select value={order.paymentStatus} onChange={(event) => updateOrder(order.id, { paymentStatus: event.target.value })} disabled={savingId === order.id}><option value="pending">Pending</option><option value="paid">Paid</option><option value="failed">Failed</option></select></label></div>
    </article>)}</div>}
  </section>;
}

function DeliveryPanel() {
  const { api } = useStore();
  const [zones, setZones] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  async function load() {
    try { setZones(await api('/api/admin/delivery-zones')); setError(''); }
    catch (requestError) { setError(requestError.message); }
  }
  useEffect(() => { load(); }, [api]);
  async function addZone(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    data.fee = Number(data.fee);
    setBusy(true);
    setError('');
    try {
      const zone = await api('/api/admin/delivery-zones', { method: 'POST', body: data });
      setZones((current) => [...current, zone].sort((a, b) => a.name.localeCompare(b.name)));
      form.reset();
      setNotice('Delivery zone added.');
      window.setTimeout(() => setNotice(''), 2400);
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  }
  async function saveZone(zone, changes) {
    setError('');
    try {
      const updated = await api(`/api/admin/delivery-zones/${zone.id}`, {
        method: 'PUT',
        body: { name: zone.name, fee: zone.fee, ...changes },
      });
      setZones((current) => current.map((item) => item.id === zone.id ? updated : item));
    } catch (requestError) { setError(requestError.message); }
  }

  return <>
    <section className="admin-card"><div className="admin-card-heading"><div><h2>Delivery areas</h2><p>Set what customers pay for delivery. Prices are in Rwandan francs.</p></div><Truck size={17} /></div>{error && <p className="form-error">{error}</p>}{notice && <p className="form-success">{notice}</p>}
      <form className="zone-add-form" onSubmit={addZone}><label>Area name<input name="name" placeholder="e.g. Rubavu" maxLength="100" required /></label><label>Delivery fee (RWF)<input name="fee" type="number" min="0" step="1" required /></label><button className="primary-button" disabled={busy}>{busy ? 'Adding…' : 'Add zone'} <Plus size={15} /></button></form>
      <div className="zone-list">{zones.map((zone) => <article className={`zone-row ${!zone.active ? 'zone-inactive' : ''}`} key={zone.id}><div><strong>{zone.name}</strong><small>{zone.active ? 'Available at checkout' : 'Hidden from checkout'}</small></div><label>Fee<input type="number" min="0" step="1" defaultValue={zone.fee} key={`${zone.id}-${zone.fee}`} onBlur={(event) => { const fee = Number(event.target.value); if (Number.isSafeInteger(fee) && fee >= 0 && fee !== Number(zone.fee)) saveZone(zone, { fee }); }} /></label><button onClick={() => saveZone(zone, { active: !zone.active })}>{zone.active ? 'Disable' : 'Enable'}</button></article>)}</div>
    </section>
  </>;
}

function StaffPanel() {
  const { api, account } = useStore();
  const [staff, setStaff] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    try { setStaff(await api('/api/admin/staff')); setError(''); }
    catch (requestError) { setError(requestError.message); }
  }
  useEffect(() => { load(); }, [api]);
  async function addStaff(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    setBusy(true);
    setError('');
    try {
      const member = await api('/api/admin/staff', { method: 'POST', body: data });
      setStaff((current) => [...current, member]);
      form.reset();
      setNotice(`${member.name} can now sign in as ${member.role}.`);
      window.setTimeout(() => setNotice(''), 2800);
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  }
  async function toggle(member) {
    setError('');
    try {
      const result = await api(`/api/admin/staff/${member.id}/active`, {
        method: 'PATCH',
        body: { active: !Boolean(member.active) },
      });
      setStaff((current) => current.map((item) => item.id === member.id ? { ...item, active: Number(result.active) } : item));
    } catch (requestError) { setError(requestError.message); }
  }

  return <>
    <section className="admin-card"><div className="admin-card-heading"><div><h2>Staff accounts</h2><p>Choose what each staff member can manage.</p></div><Shield size={17} /></div>{error && <p className="form-error">{error}</p>}{notice && <p className="form-success">{notice}</p>}
      <form className="staff-add-form" onSubmit={addStaff}><label>Name<input name="name" minLength="2" maxLength="120" required /></label><label>Work email<input name="email" type="email" required /></label><label>Temporary password<input name="password" type="password" minLength="12" maxLength="72" required /></label><label>Access<select name="role"><option value="catalog">Manage products</option><option value="orders">Manage orders and delivery</option><option value="analyst">View sales</option></select></label><button className="primary-button" disabled={busy}>{busy ? 'Creating…' : 'Create staff account'} <Plus size={15} /></button></form>
      <div className="staff-list">{staff.map((member) => <article className="staff-row" key={member.id}><div className="admin-avatar">{member.name.slice(0, 1).toUpperCase()}</div><div><strong>{member.name}</strong><small>{member.email} · {formatRole(member.role)}</small></div><span className={`staff-state ${member.active ? '' : 'inactive'}`}>{member.active ? 'Active' : 'Disabled'}</span><button disabled={member.id === account.id} onClick={() => toggle(member)}>{member.active ? 'Disable' : 'Enable'}</button></article>)}</div>
    </section>
  </>;
}
