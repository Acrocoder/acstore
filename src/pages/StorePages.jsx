import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, ChevronRight, Minus, Plus, Search, ShieldCheck, Truck } from 'lucide-react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { formatPrice, ProductActions, ProductGrid, WhatsAppIcon } from '../components/StoreLayout.jsx';

function useNotice() {
  const [notice, setNotice] = useState('');
  function showNotice(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 2600);
  }
  return [notice, showNotice];
}

function Toast({ children }) {
  return children ? <div className="toast"><Check size={17} /> {children}</div> : null;
}

function formatOrderStatus(status) {
  const labels = {
    pending_payment: 'Awaiting payment',
    pending: 'Pending',
    processing: 'Preparing order',
    shipped: 'On the way',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
    paid: 'Paid',
    failed: 'Failed',
  };
  return labels[status] || status;
}

function addProductToCart(product, addToCart, showNotice) {
  showNotice(addToCart(product)
    ? `${product.name} added to your cart`
    : `The cart already has the maximum available quantity of ${product.name}.`);
}

export function HomePage() {
  const { products, addToCart } = useStore();
  const [notice, showNotice] = useNotice();
  const featured = products.slice(0, 4);
  return (
    <>
      <main>
        <section className="hero home-hero">
          <div className="hero-copy">
            <p className="eyebrow">WELCOME TO AC STORE</p>
            <h1>Good finds for<br /><em>every day.</em></h1>
            <p className="hero-description">Shop clothes, shoes, bags, phones and more. Find what you need, add it to your bag, and order online.</p>
            <div className="hero-actions"><Link className="primary-button" to="/fashion">Shop fashion <ArrowRight size={16} /></Link><Link className="hero-secondary-link" to="/electronics">Shop electronics <ArrowRight size={14} /></Link></div>
            <div className="hero-telemetry"><span><b>1.</b> Choose products</span><span><b>2.</b> Add to bag</span><span><b>3.</b> Place your order</span></div>
          </div>
          <div className="hero-visual">
            <img className="hero-image" src="https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1400&q=90" alt="People shopping for clothes" />
            <div className="hero-image-shade" />
            <span className="hero-image-label">NEW SEASON · NEW FINDS</span>
            <div className="hero-caption"><span>SHOP ONLINE AT AC STORE</span><strong>Find something you love.</strong><Link to="/search" aria-label="Browse all products"><ArrowRight size={18} /></Link></div>
            <Link className="floating-product" to="/search"><span className="floating-icon"><Search size={17} /></span><span><small>FIND IT FASTER</small><b>Search all products</b></span><span className="floating-dot">↗</span></Link>
          </div>
        </section>

        <section className="category-quick-links" aria-label="Popular categories">
          <strong>Popular categories</strong>
          <div>
            <Link to="/search?q=Clothing">Clothing</Link>
            <Link to="/search?q=Shoes">Shoes</Link>
            <Link to="/search?q=Bags">Bags</Link>
            <Link to="/search?q=Phones">Phones</Link>
            <Link to="/search?q=Audio">Audio</Link>
          </div>
        </section>

        <section className="value-row" aria-label="Why shop AC Store">
          <div><Truck size={17} /><span>Delivery across Rwanda</span></div>
          <div><ShieldCheck size={17} /><span>Choose your delivery area at checkout</span></div>
          <div><Check size={17} /><span>Choose your payment method at checkout</span></div>
        </section>

        <section className="category-section">
          <div className="section-heading">
            <div><p className="eyebrow">SHOP BY CATEGORY</p><h2>What are you<br /><em>looking for?</em></h2></div>
            <p>Choose a category to see all available products.</p>
          </div>
          <div className="category-cards">
            <Link className="category-card fashion-card" to="/fashion">
              <img src="https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1000&q=85" alt="" />
              <span className="category-card-shade" />
              <span className="category-card-copy"><small>SHOP CLOTHES &amp; ACCESSORIES</small><strong>Fashion</strong><span>Clothes, shoes, bags, watches <ArrowRight size={15} /></span></span>
            </Link>
            <Link className="category-card tech-card" to="/electronics">
              <img src="https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=1000&q=85" alt="" />
              <span className="category-card-shade" />
              <span className="category-card-copy"><small>SHOP DEVICES &amp; ACCESSORIES</small><strong>Electronics</strong><span>Phones, computers, audio <ArrowRight size={15} /></span></span>
            </Link>
          </div>
        </section>

        <section className="shop-section">
          <div className="section-heading shop-heading">
            <div><p className="eyebrow">A FEW CUSTOMER FAVOURITES</p><h2>Popular products</h2></div>
            <Link className="text-link" to="/search">View all products <ArrowRight size={15} /></Link>
          </div>
          <ProductGrid products={featured} onAdd={(product) => addProductToCart(product, addToCart, showNotice)} />
          <Link className="view-all" to="/search">Browse all products <ArrowRight size={16} /></Link>
        </section>

        <section className="shopping-steps-section">
          <div className="section-heading">
            <div><p className="eyebrow">THREE EASY STEPS</p><h2>How to shop at AC Store</h2></div>
          </div>
          <div className="shopping-steps">
            <article><span>1</span><h3>Choose a category</h3><p>Browse fashion, electronics, or all products.</p></article>
            <article><span>2</span><h3>Add products to your bag</h3><p>Check your items and quantities before ordering.</p></article>
            <article><span>3</span><h3>Enter delivery details</h3><p>Choose your area and payment method at checkout.</p></article>
          </div>
        </section>
      </main>
      <Toast>{notice}</Toast>
    </>
  );
}

export function CatalogPage({ category }) {
  const { products, addToCart } = useStore();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [notice, showNotice] = useNotice();
  const query = params.get('q') || '';
  const visible = useMemo(() => products.filter((product) => {
    const categoryMatches = !category || product.category === category;
    const queryMatches = !query || `${product.name} ${product.category} ${product.subCategory}`.toLowerCase().includes(query.toLowerCase());
    return categoryMatches && queryMatches;
  }), [products, category, query]);
  const title = category === 'Fashion' ? 'Fashion' : category === 'Electronics' ? 'Electronics' : query ? 'Search results' : 'All products';

  return (
    <main className="catalog-page">
      <div className={`catalog-masthead ${category === 'Fashion' ? 'fashion-masthead' : category === 'Electronics' ? 'tech-masthead' : ''}`}>
        <div className="page-intro"><p className="eyebrow">AC STORE</p><h1>{title}</h1><p>{category === 'Fashion' ? 'Shop clothes, shoes, bags, watches and accessories.' : category === 'Electronics' ? 'Shop phones, computers, audio and useful accessories.' : `Browse all products${query ? ` matching “${query}”` : ''}.`}</p></div>
      </div>
      <div className="catalog-tools">
        <div className="filter-tabs">
          <button className={!category ? 'active' : ''} onClick={() => navigate('/search')}>All products</button>
          <button className={category === 'Fashion' ? 'active' : ''} onClick={() => navigate('/fashion')}>Fashion</button>
          <button className={category === 'Electronics' ? 'active' : ''} onClick={() => navigate('/electronics')}>Electronics</button>
        </div>
        <label className="catalog-search"><Search size={16} /><input value={query} onChange={(event) => setParams(event.target.value ? { q: event.target.value } : {})} placeholder="Search products" /></label>
      </div>
      <p className="result-count">{visible.length} {visible.length === 1 ? 'product' : 'products'}</p>
      <ProductGrid products={visible} onAdd={(product) => addProductToCart(product, addToCart, showNotice)} />
      <Toast>{notice}</Toast>
    </main>
  );
}

export function ProductPage() {
  const { id } = useParams();
  const { products, addToCart } = useStore();
  const [notice, showNotice] = useNotice();
  const product = products.find((item) => String(item.id) === id);
  if (!product) return <main className="empty-page"><h1>Product not found</h1><p>This product may no longer be available.</p><Link className="primary-button" to="/search">Browse all products <ArrowRight size={15} /></Link></main>;

  return (
    <main className="product-detail-page">
      <div className="breadcrumbs"><Link to="/">Home</Link><ChevronRight size={14} /><Link to={product.category === 'Fashion' ? '/fashion' : '/electronics'}>{product.category === 'Fashion' ? 'Fashion & Lifestyle' : 'Electronics & Tech'}</Link><ChevronRight size={14} /><span>{product.name}</span></div>
      <div className="product-detail">
        <div className="product-detail-image"><img src={product.image} alt={product.name} />{product.badge && <span className="product-badge">{product.badge}</span>}</div>
        <div className="product-detail-info"><p className="eyebrow">{product.category}{product.subCategory ? ` · ${product.subCategory}` : ''}</p><h1>{product.name}</h1><div className="product-price detail-price"><strong>{formatPrice(product.price)}</strong>{product.oldPrice && <del>{formatPrice(product.oldPrice)}</del>}</div><p className="detail-description">{product.description}</p><p className={Number(product.stock) > 0 ? 'stock-available' : 'stock-sold'}>{Number(product.stock) > 0 ? 'In stock' : 'Currently sold out'}</p><ProductActions className="detail-product-actions" product={product} onAdd={(item) => addProductToCart(item, addToCart, showNotice)} /><div className="detail-delivery"><Truck size={17} /><span>Delivery across Rwanda. Choose your area at checkout.</span></div></div>
      </div>
      <Toast>{notice}</Toast>
    </main>
  );
}

export function BagPage() {
  const { cart, cartTotal, changeQuantity, removeFromCart, clearCart, isDemo } = useStore();
  return (
    <main className="bag-page">
      <div className="bag-heading"><div><p className="eyebrow">YOUR CART</p><h1>Your bag <span>({cart.reduce((sum, item) => sum + item.quantity, 0)})</span></h1></div>{cart.length > 0 && <button className="clear-cart" type="button" onClick={clearCart}>Clear cart</button>}</div>
      {cart.length > 0 && <p className="cart-help">Use <strong>Remove</strong> beside a product to delete just that item, or <strong>Clear cart</strong> to empty your bag.</p>}
      {cart.length ? <div className="bag-layout">
        <div className="bag-list">{cart.map((item) => <article className="bag-item" key={item.id}>
          <Link to={`/products/${item.id}`}><img src={item.image} alt={item.name} /></Link>
          <div className="bag-item-info"><span>{item.subCategory} · {item.category}</span><Link to={`/products/${item.id}`}><strong>{item.name}</strong></Link><b>{formatPrice(item.price)}</b><div className="quantity-control"><button type="button" aria-label={`Remove one ${item.name}`} onClick={() => changeQuantity(item.id, -1)}><Minus size={13} /></button><span>{item.quantity}</span><button type="button" aria-label={`Add one ${item.name}`} onClick={() => changeQuantity(item.id, 1)} disabled={item.quantity >= Math.min(Number(item.stock), 20)}><Plus size={13} /></button></div></div>
          <button className="remove-item" type="button" onClick={() => removeFromCart(item.id)}>Remove</button>
        </article>)}</div>
        <aside className="bag-summary"><h2>Order summary</h2><p><span>Subtotal</span><strong>{formatPrice(cartTotal)}</strong></p><p><span>Delivery</span><span>{isDemo ? 'Confirm via WhatsApp' : 'Calculated at checkout'}</span></p><p className="bag-total"><span>Total</span><strong>{formatPrice(cartTotal)} + delivery</strong></p>{isDemo && <p className="checkout-warning">Preview checkout sends your order request to WhatsApp. Delivery and availability will be confirmed by the store.</p>}<Link className="primary-button" to="/checkout">Proceed to checkout <ArrowRight size={17} /></Link><Link className="continue-shopping" to="/search">Continue shopping</Link></aside>
      </div> : <div className="empty-page bag-empty"><ShoppingBagIcon /><h2>Your bag is empty</h2><p>Browse the store and add products you like.</p><Link className="primary-button" to="/search">Browse products <ArrowRight size={15} /></Link></div>}
    </main>
  );
}

function ShoppingBagIcon() {
  return <div className="empty-bag-symbol">AC</div>;
}

function AuthForm({ register = false }) {
  const { account, accountType, signIn } = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (account && accountType === 'customer') return <Navigate to="/orders" replace />;
  if (accountType === 'admin') return <Navigate to="/admin" replace />;

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    const data = Object.fromEntries(form.entries());
    try {
      await signIn(register ? '/api/auth/register' : '/api/auth/login', data, 'customer');
      navigate(params.get('redirect') || '/orders', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <p className="eyebrow">{register ? 'CREATE AN ACCOUNT' : 'WELCOME BACK'}</p>
        <h1>{register ? 'Create your account' : 'Sign in'}</h1>
        <p className="auth-subtitle">View your orders and check their delivery status.</p>
        <form onSubmit={submit}>
          {register && <label>Your name<input name="name" autoComplete="name" required minLength="2" maxLength="120" /></label>}
          <label>Email address<input name="email" type="email" autoComplete="email" required /></label>
          <label>Password<input name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} required minLength={register ? 8 : undefined} maxLength="72" /></label>
          {error && <p className="form-error">{error}</p>}
          <button className="primary-button" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'} <ArrowRight size={15} /></button>
        </form>
        <p className="auth-switch">{register ? 'Already have an account?' : 'New to AC Store?'} <Link to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create an account'}</Link></p>
      </section>
    </main>
  );
}

export function CustomerLogin() { return <AuthForm />; }
export function CustomerRegister() { return <AuthForm register />; }

export function CheckoutPage() {
  const { cart, cartTotal, clearCart, api, isDemo, catalogLoading, account, accountType, storeConfig, storeConfigError } = useStore();
  const navigate = useNavigate();
  const [zones, setZones] = useState([]);
  const [deliveryZoneId, setDeliveryZoneId] = useState('');
  const [zoneError, setZoneError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('cash_on_delivery');
  const [demoOrderHref, setDemoOrderHref] = useState('');

  useEffect(() => {
    if (catalogLoading || isDemo) return undefined;
    let active = true;
    fetch('/api/delivery-zones').then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Delivery zones are unavailable.');
      return data;
    }).then((deliveryZones) => {
      if (!active) return;
      setZones(deliveryZones);
    }).catch((loadError) => {
      if (active) setZoneError(loadError.message);
    });
    return () => { active = false; };
  }, [catalogLoading, isDemo]);

  if (!cart.length) return <Navigate to="/bag" replace />;
  if (catalogLoading) return <main className="empty-page"><p>Checking product availability…</p></main>;
  if (!isDemo && (!account || accountType !== 'customer')) return <Navigate to="/login?redirect=%2Fcheckout" replace />;
  const selectedZone = zones.find((zone) => String(zone.id) === deliveryZoneId);
  const deliveryFee = Number(selectedZone?.fee || 0);

  async function submit(event) {
    event.preventDefault();
    setError('');
    const formData = new FormData(event.currentTarget);
    if (isDemo) {
      const whatsappNumber = String(storeConfig.whatsappNumber || '').replace(/\D/g, '');
      if (whatsappNumber.length < 8 || whatsappNumber.length > 15) {
        setError(storeConfigError || 'WhatsApp ordering is unavailable. Please contact the store directly.');
        return;
      }
      const itemLines = cart.map((item) => `• ${item.name} × ${item.quantity} — ${formatPrice(Number(item.price) * item.quantity)}`);
      const message = [
        'Hello AC Store, I would like to place an order request.',
        `Name: ${formData.get('name')}`,
        `Phone: ${formData.get('phone')}`,
        `Delivery area: ${formData.get('deliveryArea')}`,
        `Address: ${formData.get('address')}`,
        '',
        ...itemLines,
        `Subtotal: ${formatPrice(cartTotal)}`,
        'Delivery fee: Please confirm with me.',
        `Payment preference: ${paymentMethod === 'mobile_money' ? 'Mobile Money' : 'Cash on delivery'}`,
        '',
        'Please confirm product availability and the final total. This request is not an order until we agree in WhatsApp.',
      ].join('\n');
      setDemoOrderHref(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`);
      return;
    }

    setBusy(true);
    try {
      const order = await api('/api/orders', {
        method: 'POST',
        body: {
          items: cart.map((item) => ({ productId: item.id, quantity: item.quantity })),
          phone: formData.get('phone'),
          address: formData.get('address'),
          deliveryZoneId: Number(formData.get('deliveryZoneId')),
          paymentMethod,
          paymentReference: formData.get('paymentReference'),
        },
      });
      clearCart();
      navigate(`/orders/${order.id}?placed=1`, { state: order });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="checkout-page">
      <div className="page-intro compact-intro"><p className="eyebrow">DELIVERY &amp; PAYMENT</p><h1>Checkout</h1><p>{isDemo ? 'Send your order request to AC Store using WhatsApp.' : `Hello ${account.name}. Enter your delivery details and choose how to pay.`}</p></div>
      {isDemo && <p className="checkout-warning">The MySQL order system is offline. You can still send a WhatsApp order request; the store must confirm stock, delivery cost and the final total before your order is accepted.</p>}
      <div className="checkout-layout">
        <form className="checkout-form" onChange={() => setDemoOrderHref('')} onSubmit={submit}>
          <section><h2>Delivery details</h2><p className="muted-copy">We’ll use these details to deliver your order and contact you.</p>{isDemo && <label>Your name<input name="name" autoComplete="name" defaultValue={account?.name || ''} required minLength="2" maxLength="120" /></label>}<label>Phone number<input name="phone" type="tel" placeholder="+250 7XX XXX XXX" pattern="\+?[0-9\s\x28\x29\x2d]{8,30}" required /></label>{isDemo ? <label>Delivery area or district<input name="deliveryArea" placeholder="e.g. Kigali, Gasabo" required maxLength="100" /></label> : <label>Delivery area<select id="delivery-zone" name="deliveryZoneId" required value={deliveryZoneId} onChange={(event) => setDeliveryZoneId(event.target.value)}><option value="" disabled>Choose your area</option>{zones.map((zone) => <option key={zone.id} value={zone.id}>{zone.name} · {formatPrice(zone.fee)}</option>)}</select></label>}{zoneError && <p className="form-error">{zoneError}</p>}<label>Street address and directions<textarea name="address" rows="3" required minLength="5" maxLength="255" placeholder="District, street, building and any helpful directions" /></label></section>
          <section><h2>Choose how to pay</h2>{storeConfig.mobileMoneyNumber && <label className="payment-option"><input type="radio" name="payment" checked={paymentMethod === 'mobile_money'} onChange={() => setPaymentMethod('mobile_money')} /><span><b>Mobile Money</b><small>Confirm payment details with the store before sending money.</small></span></label>}<label className="payment-option"><input type="radio" name="payment" checked={paymentMethod === 'cash_on_delivery'} onChange={() => setPaymentMethod('cash_on_delivery')} /><span><b>Cash on delivery</b><small>Pay when your order arrives, if confirmed by the store.</small></span></label>{paymentMethod === 'mobile_money' && <div className="payment-instructions">{storeConfig.mobileMoneyNumber ? <><b>Store Mobile Money number: {storeConfig.mobileMoneyNumber}</b><p>{storeConfig.mobileMoneyInstructions}</p><label>Payment reference (optional)<input name="paymentReference" placeholder="Mobile Money transaction ID" /></label></> : <p>Mobile Money is not available right now. Please choose cash on delivery.</p>}</div>}</section>
          {error && <p className="form-error">{error}</p>}
          {isDemo
            ? demoOrderHref
              ? <div className="whatsapp-order-ready"><a className="primary-button" href={demoOrderHref} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={18} /> Open WhatsApp to send request</a><p>Your cart stays saved. Tap <strong>Send</strong> in WhatsApp to contact the store; this page cannot confirm that the message was sent.</p></div>
              : <button className="primary-button" type="submit">Prepare WhatsApp order <ArrowRight size={17} /></button>
            : <button className="primary-button" disabled={busy || !zones.length || (paymentMethod === 'mobile_money' && !storeConfig.mobileMoneyNumber)}>{busy ? 'Placing your order…' : 'Place order'} <ArrowRight size={17} /></button>}
        </form>
        <aside className="bag-summary checkout-summary"><h2>Order summary</h2>{cart.map((item) => <div className="checkout-item" key={item.id}><img src={item.image} alt="" /><span>{item.name} × {item.quantity}</span><b>{formatPrice(Number(item.price) * item.quantity)}</b></div>)}<p><span>Subtotal</span><strong>{formatPrice(cartTotal)}</strong></p><p><span>Delivery</span><span>{isDemo ? 'Confirm via WhatsApp' : zones.length ? formatPrice(deliveryFee) : 'Choose an area'}</span></p><p className="bag-total"><span>Total</span><strong>{isDemo ? `${formatPrice(cartTotal)} + delivery` : formatPrice(cartTotal + deliveryFee)}</strong></p><small><ShieldCheck size={14} /> {isDemo ? 'The store will confirm product availability and delivery cost.' : 'Review your items and delivery fee before ordering.'}</small></aside>
      </div>
    </main>
  );
}

export function OrdersPage() {
  const { api } = useStore();
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api('/api/orders/mine').then((data) => {
      if (active) setOrders(data);
    }).catch((requestError) => {
      if (active) setError(requestError.message);
    });
    return () => { active = false; };
  }, [api]);

  return (
    <main className="orders-page">
      <p className="eyebrow">YOUR ACCOUNT</p><h1>Your orders</h1>
      {error && <p className="form-error">{error}</p>}
      {!orders.length && !error ? <div className="empty-page"><h2>You haven’t placed an order yet</h2><p>Your orders will appear here after you check out.</p><Link className="primary-button" to="/search">Browse products <ArrowRight size={15} /></Link></div> : <div className="order-list">{orders.map((order) => <OrderCard key={order.id} order={order} />)}</div>}
    </main>
  );
}

function OrderCard({ order }) {
  return <Link className="order-card" to={`/orders/${order.id}`}><div><span className="order-number">Order {order.orderNumber}</span><strong>{new Date(order.createdAt).toLocaleDateString('en-RW', { dateStyle: 'medium' })}</strong><small>{order.items.length} items · {order.paymentMethod === 'mobile_money' ? 'Mobile Money' : 'Cash on delivery'}</small></div><div><span className={`order-status status-${order.status}`}>{formatOrderStatus(order.status)}</span><strong>{formatPrice(order.total)}</strong></div><ArrowRight size={17} /></Link>;
}

export function OrderDetailPage() {
  const { id } = useParams();
  const { api } = useStore();
  const [params] = useSearchParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api(`/api/orders/${id}`).then((data) => {
      if (active) setOrder(data);
    }).catch((requestError) => {
      if (active) setError(requestError.message);
    });
    return () => { active = false; };
  }, [api, id]);

  if (error) return <main className="empty-page"><h1>We couldn't find that order.</h1><p>{error}</p><Link to="/orders" className="text-link">Back to your orders</Link></main>;
  if (!order) return <main className="empty-page"><p>Loading your order…</p></main>;
  return <main className="order-detail-page">
    {params.get('placed') && <div className="order-success"><Check size={20} /><div><strong>Order received — thank you!</strong><span>Your order is saved. We'll update its status as it moves along.</span></div></div>}
    <p className="eyebrow">ORDER DETAILS</p><h1>Order {order.orderNumber}</h1><span className={`order-status status-${order.status}`}>{formatOrderStatus(order.status)}</span>
    <div className="order-detail-layout"><section className="checkout-summary"><h2>What's in your order</h2>{order.items.map((item, index) => <div className="checkout-item" key={`${item.productId}-${index}`}><span>{item.name} × {item.quantity}</span><b>{formatPrice(item.lineTotal)}</b></div>)}<p><span>Subtotal</span><strong>{formatPrice(order.subtotal)}</strong></p><p><span>Delivery</span><strong>{formatPrice(order.deliveryFee)}</strong></p><p className="bag-total"><span>Total</span><strong>{formatPrice(order.total)}</strong></p></section><section className="checkout-summary"><h2>Delivery & payment</h2><p>{order.customerName}<br />{order.phone}<br />{order.deliveryAddress}<br />{order.deliveryZone}</p><p><span>Payment</span><strong>{order.paymentMethod === 'mobile_money' ? 'Mobile money' : 'Cash on delivery'}</strong></p><p><span>Payment status</span><span className={`order-status status-${order.paymentStatus}`}>{order.paymentStatus}</span></p>{order.paymentReference && <p><span>Payment reference</span><strong>{order.paymentReference}</strong></p>}</section></div>
    <Link className="text-link order-back" to="/orders">Back to your orders <ArrowRight size={14} /></Link>
  </main>;
}

export function NotFoundPage() {
  return <main className="empty-page"><p className="eyebrow">NOTHING TO SEE HERE</p><h1>Looks like a wrong turn.</h1><Link className="primary-button" to="/">Back to AC Store <ArrowRight size={15} /></Link></main>;
}
