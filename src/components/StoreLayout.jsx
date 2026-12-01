import { useState } from 'react';
import { ArrowRight, Search, ShoppingBag, ShoppingCart, UserRound } from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';

export function StoreLayout() {
  const { isDemo, catalogLoading } = useStore();
  return (
    <div className="app-shell">
      <div className="announcement"><span>Delivery across Rwanda</span><span>See payment options at checkout</span></div>
      <Header />
      {!catalogLoading && isDemo && <div className="demo-banner"><span /> Preview catalog — checkout requests can be sent via WhatsApp.</div>}
      <Outlet />
      <StoreFooter />
    </div>
  );
}

export function Header() {
  const { account, accountType, cartCount } = useStore();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  function search(event) {
    event.preventDefault();
    const text = query.trim();
    navigate(text ? `/search?q=${encodeURIComponent(text)}` : '/');
  }

  return (
    <header className="site-header">
      <Link className="brand" to="/" aria-label="AC Store home">
        <span className="brand-mark">AC<span>.</span></span>
        <span className="brand-lockup"><span className="brand-name">AC<span>STORE</span></span><small>FASHION &amp; ELECTRONICS</small></span>
      </Link>
      <nav className="main-nav" aria-label="Main navigation">
        <NavLink to="/fashion">Fashion</NavLink>
        <NavLink to="/electronics">Electronics</NavLink>
        <NavLink to="/search">All products</NavLink>
      </nav>
      <div className="header-actions">
        <form className="search-box" onSubmit={search}>
          <Search size={16} />
          <input aria-label="Search products" placeholder="Search" value={query} onChange={(event) => setQuery(event.target.value)} />
        </form>
        {accountType === 'admin'
          ? <Link className="admin-link" to="/admin">Admin</Link>
          : account
            ? <Link className="account-link" to="/orders" aria-label={`Orders for ${account.name}`}><UserRound size={16} /> <span>My orders</span></Link>
            : <Link className="admin-link customer-signin" to="/login">Sign in</Link>}
        <Link className="icon-button bag-button" to="/bag" aria-label={`Shopping bag, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}>
          <ShoppingBag size={18} /><span>Bag</span><span className="cart-count">{cartCount}</span>
        </Link>
      </div>
    </header>
  );
}

export function StoreFooter() {
  return (
    <footer className="site-footer">
      <Link className="brand footer-brand" to="/"><span className="brand-mark">AC<span>.</span></span><span className="brand-lockup"><span className="brand-name">AC<span>STORE</span></span><small>FASHION &amp; ELECTRONICS</small></span></Link>
      <p>Clothes, shoes, electronics and more.<br />Shop online with delivery across Rwanda.</p>
      <div><Link to="/fashion">Shop fashion <ArrowRight size={13} /></Link><Link to="/electronics">Shop electronics <ArrowRight size={13} /></Link></div>
      <small>© {new Date().getFullYear()} AC Store · Kigali, Rwanda</small>
    </footer>
  );
}

export function ProductCard({ product, onAdd }) {
  return (
    <article className="product-card">
      <div className="product-image-wrap">
        <Link to={`/products/${product.id}`} aria-label={`View ${product.name}`}>
          <img src={product.image} alt={product.name} loading="lazy" />
        </Link>
        {product.badge && <span className="product-badge">{product.badge}</span>}
      </div>
      <div className="product-info">
        <div className="product-title-row"><span className="product-category">{product.category}{product.subCategory ? ` · ${product.subCategory}` : ''}</span><span className="product-stock"><i />{Number(product.stock) > 0 ? 'In stock' : 'Sold out'}</span></div>
        <div className="product-purchase-row"><Link className="product-name-link" to={`/products/${product.id}`}><h3>{product.name}</h3></Link><div className="product-price"><strong>{formatPrice(product.price)}</strong>{product.oldPrice && <del>{formatPrice(product.oldPrice)}</del>}</div></div>
      </div>
      <ProductActions product={product} onAdd={onAdd} />
    </article>
  );
}

export function ProductActions({ product, onAdd, className = '' }) {
  const { storeConfig, storeConfigError } = useStore();
  const whatsappNumber = String(storeConfig.whatsappNumber || '').replace(/\D/g, '');
  const hasValidWhatsAppNumber = whatsappNumber.length >= 8 && whatsappNumber.length <= 15;
  const whatsappMessage = `Hi AC Store, I'm interested in ${product.name} (${formatPrice(product.price)}). ${window.location.origin}/products/${encodeURIComponent(product.id)}`;
  const whatsappHref = hasValidWhatsAppNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`
    : '';
  const whatsappUnavailableReason = storeConfigError
    ? 'Store contact details could not be loaded.'
    : 'WhatsApp contact is not available yet.';

  return (
    <div className={`product-actions ${className}`.trim()}>
      {whatsappHref
        ? <a className="product-action product-whatsapp" href={whatsappHref} target="_blank" rel="noopener noreferrer" aria-label={`Ask about ${product.name} on WhatsApp`}><WhatsAppIcon /><span>WhatsApp</span></a>
        : <button className="product-action product-whatsapp" type="button" disabled title={whatsappUnavailableReason} aria-label={`WhatsApp is unavailable for ${product.name}`}><WhatsAppIcon /><span>WhatsApp</span></button>}
      <button className="product-action quick-add" onClick={() => onAdd(product)} aria-label={`Add ${product.name} to cart`} disabled={Number(product.stock) < 1}>
        <ShoppingCart size={16} /><span>{Number(product.stock) > 0 ? 'Add to cart' : 'Sold out'}</span>
      </button>
    </div>
  );
}

export function WhatsAppIcon({ size = 16 }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path fill="currentColor" d="M12.04 2a9.9 9.9 0 0 0-8.47 15.03L2 22l5.12-1.34A9.9 9.9 0 1 0 12.04 2Z" />
      <path d="M8.2 6.9c-.3-.5-.6-.5-.9-.5h-.7c-.3 0-.7.1-1 .5-.4.4-1.3 1.3-1.3 3.1s1.3 3.6 1.5 3.9c.2.2 2.6 4.1 6.4 5.6 3.2 1.3 3.9 1 4.6.9.7-.1 2.2-.9 2.5-1.8.3-.9.3-1.6.2-1.8-.1-.2-.3-.3-.7-.5l-2.5-1.2c-.3-.1-.6-.2-.8.2-.2.4-1 1.2-1.2 1.5-.2.2-.4.3-.8.1-.4-.2-1.6-.6-3-1.9-1.1-1-1.9-2.3-2.1-2.7-.2-.4 0-.6.2-.8l.6-.7c.2-.2.3-.4.4-.6.1-.2 0-.5 0-.7L8.2 6.9Z" fill="#fff" transform="translate(2.2 0) scale(.82)" />
    </svg>
  );
}

export function ProductGrid({ products, onAdd }) {
  if (!products.length) {
    return <div className="empty-results"><Search size={22} /><p>No products match your search.</p><Link className="text-link" to="/search">View all products <ArrowRight size={15} /></Link></div>;
  }
  return <div className="product-grid">{products.map((product) => <ProductCard key={product.id} product={product} onAdd={onAdd} />)}</div>;
}

export function formatPrice(value) {
  return new Intl.NumberFormat('en-RW', {
    style: 'currency',
    currency: 'RWF',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}
