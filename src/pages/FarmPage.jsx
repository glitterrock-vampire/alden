import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import Navbar from '@/components/home/Navbar';
import Footer from '@/components/home/Footer';
import { ShoppingCart, X, Plus, Minus, Trash2 } from 'lucide-react';
import './FarmPage.css';

const FarmScene = lazy(() => import('./FarmScene'));

const readFarmStorage = (key, fallback) => {
  try {
    const saved = window.localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
};

function HeroParallax() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const opacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);

  return (
    <section ref={ref} className="relative h-screen overflow-hidden flex items-end pb-20" data-scene="hero">
      <div className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />

      <motion.div style={{ opacity }} className="relative z-10 w-full px-8 md:px-16 pointer-events-none">
        <p className="text-green-600/70 text-[10px] tracking-[0.5em] font-mono uppercase mb-4">
          Kingston, Jamaica — Est. 2024
        </p>
        <h1
          className="font-black text-white uppercase leading-none"
          style={{ fontSize: 'clamp(4rem, 18vw, 14rem)', letterSpacing: '-0.03em', fontFamily: 'Koulen, cursive', textShadow: '0 4px 40px rgba(0,0,0,.55)' }}
        >
          ALDEN'S<br />FARM
        </h1>
        <p className="text-white/70 text-sm font-mono tracking-wider mt-6 max-w-md">
          Fresh from our farm to your table. Local produce. Sustainable farming. Kingston, Jamaica.
        </p>
      </motion.div>
    </section>
  );
}

const FARM_PRODUCTS = [
  // PRODUCE - Fresh from our farm
  {
    name: "Free-Range Eggs",
    description: "Fresh eggs from pasture-raised chickens",
    price: "USD $8/dozen",
    category: "produce",
    inStock: true,
    image: "https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=400&h=300&fit=crop",
    affiliateLink: "https://agrotonomy.com/eggs"
  },
  {
    name: "Pasture-Raised Chicken",
    description: "Premium quality chicken meat",
    price: "USD $15/lb",
    category: "produce",
    inStock: true,
    image: "https://images.unsplash.com/photo-1598103442097-8b74394b95c6?w=400&h=300&fit=crop",
    affiliateLink: "https://agrotonomy.com/chicken"
  },
  {
    name: "Weekly Produce Box",
    description: "Seasonal vegetables and fruits",
    price: "J$3,800-4,200/box",
    category: "produce",
    inStock: true,
    image: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&h=300&fit=crop",
    affiliateLink: "https://agrotonomy.com/produce-box"
  },
  {
    name: "Fresh Herbs Bundle",
    description: "Basil, thyme, cilantro, scallions",
    price: "USD $12/bundle",
    category: "produce",
    inStock: true,
    image: "https://images.unsplash.com/photo-1509722747041-616f39c5c5e4?w=400&h=300&fit=crop",
    affiliateLink: "https://agrotonomy.com/herbs"
  },
  {
    name: "Organic Honey",
    description: "Raw local honey from our hives",
    price: "USD $18/jar",
    category: "produce",
    inStock: true,
    image: "https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=400&h=300&fit=crop",
    affiliateLink: "https://agrotonomy.com/honey"
  },
  // START YOUR FARM - Equipment & Supplies
  {
    name: "Tower Garden Kit",
    description: "Complete vertical farming system",
    price: "USD $129",
    category: "equipment",
    inStock: true,
    image: "https://images.unsplash.com/photo-1530836369250-ef8f732797e0?w=400&h=300&fit=crop",
    affiliateLink: "https://agrotonomy.com/tower-garden"
  },
  {
    name: "Seed Starter Kit",
    description: "20 heirloom vegetable seed varieties",
    price: "USD $35",
    category: "seeds",
    inStock: true,
    image: "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?w=400&h=300&fit=crop",
    affiliateLink: "https://agrotonomy.com/seeds"
  },
  {
    name: "Chicken Coop Starter",
    description: "DIY coop kit for 6-8 hens",
    price: "USD $199",
    category: "equipment",
    inStock: true,
    image: "https://images.unsplash.com/photo-1548550023-2bdb3c5c3c3a?w=400&h=300&fit=crop",
    affiliateLink: "https://agrotonomy.com/coop"
  },
  {
    name: "Organic Compost",
    description: "Nutrient-rich compost for gardens",
    price: "USD $12/bag",
    category: "supplies",
    inStock: true,
    image: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=400&h=300&fit=crop",
    affiliateLink: "https://agrotonomy.com/compost"
  },
  {
    name: "Garden Tool Set",
    description: "Essential hand tools and gloves",
    price: "USD $55",
    category: "tools",
    inStock: true,
    image: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=400&h=300&fit=crop",
    affiliateLink: "https://agrotonomy.com/tools"
  },
  {
    name: "Irrigation System",
    description: "Drip irrigation for 100 sq ft",
    price: "USD $89",
    category: "equipment",
    inStock: true,
    image: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=400&h=300&fit=crop",
    affiliateLink: "https://agrotonomy.com/irrigation"
  },
  {
    name: "Soil Test Kit",
    description: "Professional pH & nutrient testing",
    price: "USD $25",
    category: "supplies",
    inStock: true,
    image: "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?w=400&h=300&fit=crop",
    affiliateLink: "https://agrotonomy.com/soil-test"
  },
  {
    name: "Compost Bin",
    description: "80-gallon tumbling composter",
    price: "USD $75",
    category: "equipment",
    inStock: true,
    image: "https://images.unsplash.com/photo-1548550023-2bdb3c5c3c3a?w=400&h=300&fit=crop",
    affiliateLink: "https://agrotonomy.com/compost-bin"
  }
];

// Which 3D scene plays while each product row is in view.
const SCENE_BY_PRODUCT = {
  'Free-Range Eggs': 'coop', 'Pasture-Raised Chicken': 'coop', 'Chicken Coop Starter': 'coop',
  'Weekly Produce Box': 'box', 'Fresh Herbs Bundle': 'box', 'Organic Honey': 'box',
  'Tower Garden Kit': 'tower', 'Irrigation System': 'tower',
};
const sceneFor = (product) => SCENE_BY_PRODUCT[product.name] || 'field';

const CATEGORY_FILTERS = [
  { id: 'all', label: 'All Products' },
  { id: 'produce', label: 'Fresh Produce' },
  { id: 'equipment', label: 'Farm Equipment' },
  { id: 'seeds', label: 'Seeds' },
  { id: 'tools', label: 'Tools' },
  { id: 'supplies', label: 'Supplies' }
];

const DELIVERY_ZONES = [
  { area: "Kingston & St. Andrew", fee: "Free", days: "Tuesday & Friday" },
  { area: "St. Catherine", fee: "USD $5", days: "Wednesday & Saturday" },
  { area: "Portmore", fee: "USD $3", days: "Tuesday & Friday" },
  { area: "Other Areas", fee: "Contact for pricing", days: "Custom schedule" }
];



export default function FarmPage() {
  const pageRef = useRef(null);
  const [scene, setScene] = useState('hero');
  const [activeCategory, setActiveCategory] = useState('all');
  const [cart, setCart] = useState(() => readFarmStorage('alden-farm-cart', []));
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [profile, setProfile] = useState(() => readFarmStorage('alden-farm-profile', {
    name: '',
    email: '',
    phone: '',
    deliveryAddress: '',
  }));
  const [quantities, setQuantities] = useState({});

  useEffect(() => {
    window.localStorage.setItem('alden-farm-cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    window.localStorage.setItem('alden-farm-profile', JSON.stringify(profile));
  }, [profile]);

  const addToCart = (product) => {
    const quantity = quantities[product.name] || 1;
    const existingItem = cart.find(item => item.name === product.name);
    
    if (existingItem) {
      setCart(cart.map(item => 
        item.name === product.name 
          ? { ...item, quantity: item.quantity + quantity }
          : item
      ));
    } else {
      setCart([...cart, { ...product, quantity }]);
    }
    
    setIsCartOpen(true);
  };

  const updateQuantity = (productName, newQuantity) => {
    if (newQuantity < 1) return;
    setQuantities({ ...quantities, [productName]: newQuantity });
  };

  const updateCartQuantity = (productName, newQuantity) => {
    if (newQuantity < 1) {
      setCart(cart.filter(item => item.name !== productName));
    } else {
      setCart(cart.map(item => 
        item.name === productName 
          ? { ...item, quantity: newQuantity }
          : item
      ));
    }
  };

  const removeFromCart = (productName) => {
    setCart(cart.filter(item => item.name !== productName));
  };

  const cartTotal = cart.reduce((sum, item) => {
    const priceText = item.price.match(/[\d,.]+/)?.[0] || '0';
    const price = parseFloat(priceText.replace(/,/g, ''));
    return sum + (price * item.quantity);
  }, 0);

  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // the fixed 3D background follows the page: each section or product row sets the scene as it crosses the middle of the screen
  useEffect(() => {
    const root = pageRef.current;
    if (!root || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting && entry.target.dataset.scene) setScene(entry.target.dataset.scene); });
    }, { rootMargin: '-50% 0px -50% 0px' });
    const watch = () => { root.querySelectorAll('[data-scene]').forEach((node) => io.observe(node)); };
    watch();
    const mo = new MutationObserver(watch); // product rows change when the category changes
    mo.observe(root, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, []);

  return (
    <div className="farm-page min-h-screen bg-background" ref={pageRef}>
      <Suspense fallback={null}><FarmScene scene={scene} /></Suspense>
      <Navbar
        farmActions={{
          cartItemCount,
          onCartClick: () => {
            setIsProfileOpen(false);
            setIsCartOpen(true);
          },
          onProfileClick: () => {
            setIsCartOpen(false);
            setIsProfileOpen(true);
          },
        }}
      />
      
      {/* Hero Section */}
      <HeroParallax />

      {/* Farm Header */}
      <section className="py-20 md:py-32 px-6 md:px-10 text-center bg-background" data-scene="field">
        <div className="max-w-3xl mx-auto">
          <h2 style={{ fontFamily: 'Koulen, cursive', fontSize: 'clamp(2rem, 4vw, 3.75rem)', marginBottom: '2rem', color: 'hsl(var(--foreground))' }}>ALDEN'S FARM</h2>
          <p className="text-xs tracking-[0.2em] text-green-500 uppercase mb-5">Whole Foods · Chicken · Eggs · Supplies</p>
          <p style={{ fontFamily: 'Roboto Mono, monospace', fontSize: '1rem', color: 'hsl(var(--muted-foreground))', lineHeight: '1.6' }}>
            Fresh from farm to Kingston. Partnering with Agrotonomy for sustainable local produce and farm supplies. Supporting local agriculture and bringing quality products to your table.
          </p>
        </div>
      </section>

      {/* Shop Section */}
      <section id="products" className="py-20 px-6 md:px-10 bg-background">
        <div className="max-w-6xl mx-auto">
          <h2 style={{ fontFamily: 'Koulen, cursive', fontSize: 'clamp(2.25rem, 4vw, 3rem)', marginBottom: '1rem', color: 'hsl(var(--foreground))', textAlign: 'center' }}>Farm Shop</h2>
          <p style={{ fontFamily: 'Roboto Mono, monospace', fontSize: '1rem', color: 'hsl(var(--muted-foreground))', textAlign: 'center', marginBottom: '2rem' }}>
            Fresh produce from our farm · Supplies to start your own
          </p>

          {/* Category tabs */}
          <div className="farm-tabs" role="group" aria-label="Product category">
            {CATEGORY_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setActiveCategory(filter.id)}
                aria-pressed={activeCategory === filter.id}
                className={activeCategory === filter.id ? 'is-active' : ''}
              >
                {filter.label}
              </button>
            ))}
          </div>

          <ul className="farm-list">
            {FARM_PRODUCTS
              .filter((product) => activeCategory === 'all' || product.category === activeCategory)
              .map((product) => (
                <motion.li
                  key={product.name}
                  className="farm-row"
                  data-scene={sceneFor(product)}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.5 }}
                >
                  <span className="farm-row-fill" aria-hidden="true" />
                  <img className="farm-row-image" src={product.image} alt={product.name} loading="lazy" />
                  <div className="farm-row-info">
                    <span className="farm-row-tag">{product.category}{product.inStock ? '' : ' · out of stock'}</span>
                    <h3>{product.name}</h3>
                    <p>{product.description}</p>
                  </div>
                  <div className="farm-row-price">{product.price}</div>
                  <div className="farm-row-buy">
                    <div className="farm-qty" role="group" aria-label={`Quantity of ${product.name}`}>
                      <button type="button" onClick={() => updateQuantity(product.name, (quantities[product.name] || 1) - 1)} disabled={(quantities[product.name] || 1) <= 1} aria-label="Fewer">−</button>
                      <span>{quantities[product.name] || 1}</span>
                      <button type="button" onClick={() => updateQuantity(product.name, (quantities[product.name] || 1) + 1)} aria-label="More">+</button>
                    </div>
                    <button type="button" className="farm-add" onClick={() => addToCart(product)} disabled={!product.inStock}>
                      <ShoppingCart className="w-4 h-4" />
                      {product.inStock ? 'Add to cart' : 'Out of stock'}
                    </button>
                  </div>
                </motion.li>
              ))}
          </ul>
        </div>
      </section>

      {/* Delivery Information */}
      <section className="py-20 px-6 md:px-10 bg-background" data-scene="van">
        <div className="max-w-6xl mx-auto">
          <h2 style={{ fontFamily: 'Koulen, cursive', fontSize: 'clamp(2.25rem, 4vw, 3rem)', marginBottom: '4rem', color: 'hsl(var(--foreground))', textAlign: 'center' }}>Delivery & Pickup</h2>
          <ul className="farm-zones">
            {DELIVERY_ZONES.map((zone) => (
              <li key={zone.area} className="farm-zone">
                <h3>{zone.area}</h3>
                <dl>
                  <div><dt>Delivery fee</dt><dd>{zone.fee}</dd></div>
                  <div><dt>Delivery days</dt><dd>{zone.days}</dd></div>
                </dl>
              </li>
            ))}
          </ul>
          <p className="farm-note">
            <strong>Affiliate partnership:</strong> orders are fulfilled through our partner Agrotonomy. Your purchase supports local Jamaican farmers and sustainable agriculture.
          </p>
        </div>
      </section>

      {/* Partnership Section */}
      <section className="py-20 px-6 md:px-10 bg-background" data-scene="tower">
        <div className="max-w-6xl mx-auto">
          <h2 style={{ fontFamily: 'Koulen, cursive', fontSize: 'clamp(2.25rem, 4vw, 3rem)', marginBottom: '4rem', color: 'hsl(var(--foreground))', textAlign: 'center' }}>Our Partnership with Agrotonomy</h2>
          <div className="grid md:grid-cols-2 gap-12 md:gap-16 items-center">
            <div className="text-base text-muted-foreground leading-relaxed space-y-5" style={{ fontFamily: 'Roboto Mono, monospace' }}>
              <p>ALDEN'S FARM partners with Agrotonomy to bring you fresh local produce and practical growing supplies. Together, we support sustainable agriculture and connect Kingston residents with quality, farm-fresh products.</p>
              <p>Through this partnership, we ensure that every product meets the highest standards of quality and freshness, while supporting local farmers and promoting food security in Jamaica.</p>
            </div>
            <div className="flex flex-col gap-6">
              {[
                { icon: 'F', title: 'Fresh Products', desc: 'Daily harvest and delivery' },
                { icon: 'L', title: 'Local Support', desc: 'Supporting Jamaican farmers' },
                { icon: 'S', title: 'Sustainable', desc: 'Eco-friendly farming practices' }
              ].map((benefit) => (
                <div key={benefit.title} className="farm-benefit">
                  <span className="text-4xl text-green-500/80" style={{ fontFamily: 'Koulen, cursive' }}>{benefit.icon}</span>
                  <div>
                    <h4 style={{ fontFamily: 'Koulen, cursive', fontSize: '1.125rem', marginBottom: '0.25rem', color: 'hsl(var(--foreground))' }}>{benefit.title}</h4>
                    <p style={{ fontFamily: 'Roboto Mono, monospace', fontSize: '0.875rem', color: 'hsl(var(--muted-foreground))' }}>{benefit.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 md:py-32 px-6 md:px-10 text-center bg-background" data-scene="box">
        <div className="max-w-2xl mx-auto">
          <h2 style={{ fontFamily: 'Koulen, cursive', fontSize: 'clamp(2.25rem, 4vw, 3rem)', marginBottom: '1.25rem', color: 'hsl(var(--foreground))' }}>Ready to Order Fresh Produce?</h2>
          <p style={{ fontFamily: 'Roboto Mono, monospace', fontSize: '1rem', color: 'hsl(var(--muted-foreground))', marginBottom: '2.5rem' }}>Support local farmers and enjoy farm-fresh quality</p>
          <div className="flex flex-col sm:flex-row gap-5 justify-center">
            <a href="#products" className="py-4 px-8 bg-white text-black text-sm tracking-wider uppercase rounded-lg hover:bg-white/90 transition-all min-w-[180px]" style={{ fontFamily: 'Roboto Mono, monospace' }}>
              Shop Products
            </a>
            <a href="/contact" className="py-4 px-8 bg-transparent border border-white/50 text-white text-sm tracking-wider uppercase rounded-lg hover:bg-white/10 transition-all min-w-[180px]" style={{ fontFamily: 'Roboto Mono, monospace' }}>
              Contact Us
            </a>
          </div>
        </div>
      </section>

      {isProfileOpen && (
        <>
          <button
            type="button"
            className="farm-panel-backdrop"
            onClick={() => setIsProfileOpen(false)}
            aria-label="Close profile"
          />
          <aside className="farm-profile-panel" aria-label="Your farm profile">
            <div className="farm-panel-heading">
              <div>
                <span className="farm-panel-eyebrow">ALDEN'S FARM</span>
                <h2>Your profile</h2>
              </div>
              <button type="button" onClick={() => setIsProfileOpen(false)} aria-label="Close profile">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              className="farm-profile-form"
              onSubmit={(event) => {
                event.preventDefault();
                setIsProfileOpen(false);
              }}
            >
              <label>
                Name
                <input value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} autoComplete="name" />
              </label>
              <label>
                Email
                <input type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} autoComplete="email" />
              </label>
              <label>
                Phone
                <input type="tel" value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} autoComplete="tel" />
              </label>
              <label>
                Delivery address
                <textarea value={profile.deliveryAddress} onChange={(event) => setProfile({ ...profile, deliveryAddress: event.target.value })} autoComplete="street-address" rows={3} />
              </label>
              <button type="submit" className="farm-profile-save">Save profile</button>
              <p>Saved on this device for faster checkout.</p>
            </form>
          </aside>
        </>
      )}

      {/* Cart Sidebar */}
      {isCartOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            onClick={() => setIsCartOpen(false)}
          />
          
          {/* Cart Panel */}
          <div className="fixed right-0 top-0 h-full w-full max-w-md bg-background border-l border-white/10 z-50 flex flex-col">
            {/* Cart Header */}
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <h2 className="text-xl font-bold" style={{ fontFamily: 'Koulen, cursive' }}>
                Your Cart ({cartItemCount})
              </h2>
              <button 
                onClick={() => setIsCartOpen(false)}
                className="p-2 hover:bg-white/10 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto p-6">
              {cart.length === 0 ? (
                <div className="text-center py-12">
                  <ShoppingCart className="w-16 h-16 mx-auto mb-4 opacity-30" />
                  <p className="text-muted-foreground" style={{ fontFamily: 'Roboto Mono, monospace' }}>
                    Your cart is empty
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {cart.map((item) => (
                    <div 
                      key={item.name}
                      className="bg-white/5 border border-white/10 rounded-lg p-4 flex gap-4"
                    >
                      {/* Item Image */}
                      <div className="w-20 h-20 bg-green-900/30 rounded-lg flex items-center justify-center flex-shrink-0">
                        {item.image ? (
                          <img src={item.image} alt={item.name} className="w-full h-full object-cover rounded-lg" />
                        ) : (
                          <span className="text-2xl">🌱</span>
                        )}
                      </div>
                      
                      {/* Item Details */}
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold truncate" style={{ fontFamily: 'Koulen, cursive' }}>
                          {item.name}
                        </h4>
                        <p className="text-sm text-muted-foreground mb-2" style={{ fontFamily: 'Roboto Mono, monospace' }}>
                          {item.price}
                        </p>
                        
                        {/* Quantity Controls */}
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => updateCartQuantity(item.name, item.quantity - 1)}
                            className="p-1 hover:bg-white/10 rounded transition-colors"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="px-3 py-1 bg-white/10 rounded font-mono text-sm min-w-[3rem] text-center">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateCartQuantity(item.name, item.quantity + 1)}
                            className="p-1 hover:bg-white/10 rounded transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => removeFromCart(item.name)}
                            className="p-1 hover:bg-red-500/20 text-red-400 rounded transition-colors ml-auto"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            {/* Cart Footer */}
            {cart.length > 0 && (
              <div className="border-t border-white/10 p-6 space-y-4">
                <div className="flex items-center justify-between text-lg">
                  <span style={{ fontFamily: 'Roboto Mono, monospace' }}>Total</span>
                  <span className="font-bold text-green-400" style={{ fontFamily: 'Koulen, cursive' }}>
                    USD ${cartTotal.toFixed(2)}
                  </span>
                </div>
                <button 
                  className="w-full py-4 bg-white text-black font-bold rounded-lg hover:bg-green-400 transition-all uppercase tracking-wider"
                  style={{ fontFamily: 'Roboto Mono, monospace' }}
                  onClick={() => alert('Checkout coming soon with CMS integration!')}
                >
                  Proceed to Checkout
                </button>
                <p className="text-xs text-center text-muted-foreground" style={{ fontFamily: 'Roboto Mono, monospace' }}>
                  CMS integration coming soon for inventory management
                </p>
              </div>
            )}
          </div>
        </>
      )}

      <Footer />

    </div>
  );
}