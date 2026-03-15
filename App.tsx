import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Smartphone, 
  Watch, 
  Headphones, 
  Zap, 
  Menu, 
  X, 
  ChevronRight, 
  Plus, 
  Trash2, 
  Edit, 
  LogOut,
  ShoppingBag,
  Search,
  Settings,
  Speaker,
  Battery,
  Usb,
  Plug,
  Shield,
  Cpu,
  Layers,
  Share2,
  CheckCircle,
  Copy,
  QrCode,
  Monitor,
  ExternalLink,
  MessageCircle
} from 'lucide-react';

// Types
interface Category {
  id: number;
  name: string;
  image_url?: string;
  subcategories: { id: number; name: string; image_url?: string }[];
}

interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  image_url: string;
  category_id: number;
  is_out_of_stock: number;
}

const LOGO_URL = "https://ais-pre-5auldmaywi5kwme4jxram7-118477637653.europe-west1.run.app/step-2-image.png";

export default function App() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showPurchaseModal, setShowPurchaseModal] = useState<{product: Product} | null>(null);
  const [showQuickView, setShowQuickView] = useState<Product | null>(null);
  const [showNotifyModal, setShowNotifyModal] = useState<Product | null>(null);
  const [notifyContact, setNotifyContact] = useState("");
  const [adminNotifications, setAdminNotifications] = useState<{id: number, contact_info: string}[]>([]);
  const [showAdminNotifications, setShowAdminNotifications] = useState<Product | null>(null);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallButton, setShowInstallButton] = useState(false);
  const [showAutoInstallModal, setShowAutoInstallModal] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  
  // Admin Form State
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [editingCategory, setEditingCategory] = useState<Partial<Category> & { parent_id?: number | null } | null>(null);
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [isUploadingCategory, setIsUploadingCategory] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchCategories();
    fetchProducts();

    // Check if iOS
    const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
    setIsIOS(isIOSDevice);

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallButton(true);
      
      // Auto show modal on first visit
      const hasSeenPrompt = localStorage.getItem('tatchi_install_prompt_seen');
      if (!hasSeenPrompt) {
        setShowAutoInstallModal(true);
      }
    });

    // For iOS, show modal if not in standalone mode and first visit
    if (isIOSDevice && !(window.navigator as any).standalone) {
      const hasSeenPrompt = localStorage.getItem('tatchi_install_prompt_seen');
      if (!hasSeenPrompt) {
        setShowAutoInstallModal(true);
      }
    }

    window.addEventListener('appinstalled', () => {
      setShowInstallButton(false);
      setDeferredPrompt(null);
      setShowAutoInstallModal(false);
    });
  }, []);

  const handleInstallClick = async () => {
    localStorage.setItem('tatchi_install_prompt_seen', 'true');
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setShowInstallButton(false);
      }
      setDeferredPrompt(null);
    }
    setShowAutoInstallModal(false);
  };

  const fetchCategories = async () => {
    const res = await fetch('/api/categories');
    const data = await res.json();
    setCategories(data);
  };

  const fetchProducts = async (catId?: number) => {
    const url = catId ? `/api/products?categoryId=${catId}` : '/api/products';
    const res = await fetch(url);
    const data = await res.json();
    setProducts(data);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (data.success) {
      setIsAdmin(true);
      setShowLogin(false);
    } else {
      alert("خطأ في اسم المستخدم أو كلمة المرور");
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    const method = editingProduct.id ? 'PUT' : 'POST';
    const url = editingProduct.id ? `/api/products/${editingProduct.id}` : '/api/products';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...editingProduct,
        is_out_of_stock: editingProduct.is_out_of_stock ? 1 : 0
      })
    });

    if (res.ok) {
      setEditingProduct(null);
      fetchProducts(selectedCategory || undefined);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;

    const method = editingCategory.id ? 'PUT' : 'POST';
    const url = editingCategory.id ? `/api/categories/${editingCategory.id}` : '/api/categories';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingCategory)
    });

    if (res.ok) {
      setEditingCategory(null);
      fetchCategories();
    }
  };

  const handleDeleteCategory = async (id: number) => {
    if (!confirm("هل أنت متأكد من حذف هذه الفئة؟ سيتم حذف جميع الفئات الفرعية التابعة لها.")) return;
    await fetch(`/api/categories/${id}`, { method: 'DELETE' });
    fetchCategories();
  };

  const handleNotifyRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showNotifyModal || !notifyContact) return;

    await fetch('/api/notifications/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: showNotifyModal.id, contactInfo: notifyContact })
    });

    alert("تم تسجيل طلبك بنجاح! سنقوم بإخطارك فور توفر المنتج.");
    setShowNotifyModal(null);
    setNotifyContact("");
  };

  const fetchAdminNotifications = async (productId: number) => {
    const res = await fetch(`/api/notifications/requests/${productId}`);
    const data = await res.json();
    setAdminNotifications(data);
  };

  const clearNotifications = async (productId: number) => {
    if (!confirm("هل أنت متأكد من مسح جميع طلبات الإخطار لهذا المنتج؟")) return;
    await fetch(`/api/notifications/requests/${productId}`, { method: 'DELETE' });
    setShowAdminNotifications(null);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'product' | 'category' = 'product') => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (type === 'product') {
      if (!editingProduct) return;
      setIsUploading(true);
    } else {
      if (!editingCategory) return;
      setIsUploadingCategory(true);
    }

    const formData = new FormData();
    formData.append('image', file);

    try {
      console.log("Starting upload for", file.name, "Type:", type);
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      
      if (!res.ok) {
        const text = await res.text();
        console.error("Upload failed with status:", res.status, text);
        throw new Error(`Upload failed with status ${res.status}: ${text}`);
      }

      const data = await res.json();
      console.log("Upload response:", data);
      if (data.success) {
        if (type === 'product') {
          setEditingProduct({ ...editingProduct!, image_url: data.imageUrl });
        } else {
          setEditingCategory({ ...editingCategory!, image_url: data.imageUrl });
        }
      } else {
        throw new Error(data.message || "Unknown server error");
      }
    } catch (error: any) {
      console.error("Upload failed details:", error);
      alert(`فشل رفع الصورة: ${error.message || "خطأ في الاتصال بالسيرفر"}`);
    } finally {
      if (type === 'product') setIsUploading(false);
      else setIsUploadingCategory(false);
    }
  };

  const handleDeleteProduct = async (id: number) => {
    if (!confirm("هل أنت متأكد من حذف هذا المنتج؟")) return;
    await fetch(`/api/products/${id}`, { method: 'DELETE' });
    fetchProducts(selectedCategory || undefined);
  };

  const handleAddToCart = (product: Product) => {
    setShowPurchaseModal({ product });
  };

  const getCategoryImage = (cat: { name: string, image_url?: string }) => {
    if (cat.image_url) return cat.image_url;
    const name = cat.name;
    const lowerName = name.toLowerCase();
    if (lowerName.includes('جوالات') || lowerName.includes('ايفون') || lowerName.includes('سامسونج')) 
      return "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&q=80&w=800";
    if (lowerName.includes('سماعات')) 
      return "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=800";
    if (lowerName.includes('غلافات') || lowerName.includes('حماية')) 
      return "https://images.unsplash.com/photo-1603302576837-37561b2e2302?auto=format&fit=crop&q=80&w=800";
    if (lowerName.includes('شواحن') || lowerName.includes('بطارية')) 
      return "https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&q=80&w=800";
    if (lowerName.includes('ساعات')) 
      return "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=800";
    return `https://picsum.photos/seed/${name}/800/600`;
  };

  const CategoryIcon = ({ name, className = "w-5 h-5" }: { name: string, className?: string }) => {
    const lowerName = name.toLowerCase();
    if (lowerName.includes('جوالات') || lowerName.includes('ايفون') || lowerName.includes('سامسونج') || lowerName.includes('ردمي') || lowerName.includes('موترلا')) 
      return <Smartphone className={className} />;
    if (lowerName.includes('غلافات') || lowerName.includes('حماية')) 
      return <Shield className={className} />;
    if (lowerName.includes('سماعات')) 
      return <Headphones className={className} />;
    if (lowerName.includes('مكبرات') || lowerName.includes('صوت')) 
      return <Speaker className={className} />;
    if (lowerName.includes('خوازن') || lowerName.includes('بطارية')) 
      return <Battery className={className} />;
    if (lowerName.includes('شواحن') || lowerName.includes('توصيلات') || lowerName.includes('كهربائيات')) 
      return <Plug className={className} />;
    if (lowerName.includes('إلكترونيات')) 
      return <Cpu className={className} />;
    if (lowerName.includes('توصيلات') || lowerName.includes('usb')) 
      return <Usb className={className} />;
    
    return <Layers className={className} />;
  };

  return (
    <div className="min-h-screen bg-neutral-50 font-sans text-right" dir="rtl">
      {/* Header */}
      <header className="bg-black text-white sticky top-0 z-50 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="lg:hidden">
              {isMenuOpen ? <X /> : <Menu />}
            </button>
            <div className="h-12 w-auto overflow-hidden">
              <img 
                src={LOGO_URL} 
                alt="تاتشي فون" 
                className="h-full object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-8">
            {categories.map(cat => (
              <button 
                key={cat.id}
                onClick={() => {
                  setSelectedCategory(cat.id);
                  fetchProducts(cat.id);
                }}
                className={`flex items-center gap-2 hover:text-amber-500 transition-colors ${selectedCategory === cat.id ? 'text-amber-500 font-bold' : ''}`}
              >
                <CategoryIcon name={cat.name} className="w-4 h-4" />
                {cat.name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 md:gap-4 overflow-x-auto scrollbar-hide whitespace-nowrap py-1 px-2 -mx-2">
            <button 
              onClick={() => setShowShareModal(true)}
              className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl text-sm transition-all shrink-0"
              title="مشاركة المتجر"
            >
              <Share2 size={16} />
              <span className="hidden sm:inline">مشاركة المتجر</span>
            </button>
            {showInstallButton && (
              <button 
                onClick={() => setShowAutoInstallModal(true)}
                className="hidden md:flex items-center gap-2 bg-amber-500 text-black px-4 py-2 rounded-xl text-sm font-bold hover:bg-amber-400 transition-all shrink-0"
              >
                <Smartphone size={16} />
                تثبيت التطبيق
              </button>
            )}
            {isAdmin ? (
              <div className="flex items-center gap-2 shrink-0">
                <button 
                  onClick={() => {
                    // This is a visual confirmation for the user
                    const btn = document.getElementById('save-all-btn');
                    if (btn) {
                      btn.innerHTML = '<span class="flex items-center gap-2"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check-circle"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg> تم الحفظ بنجاح</span>';
                      btn.classList.replace('bg-green-600', 'bg-green-500');
                      setTimeout(() => {
                        btn.innerHTML = '<span class="flex items-center gap-2"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check-circle"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg> حفظ التغييرات</span>';
                        btn.classList.replace('bg-green-500', 'bg-green-600');
                      }, 2000);
                    }
                  }}
                  id="save-all-btn"
                  className="bg-green-600 px-3 py-1 rounded-lg flex items-center gap-2 text-sm transition-all hover:bg-green-700 shrink-0"
                >
                  <CheckCircle size={16} /> حفظ التغييرات
                </button>
                <button onClick={() => setIsAdmin(false)} className="bg-red-600 px-3 py-1 rounded-lg flex items-center gap-2 text-sm shrink-0">
                  <LogOut size={16} /> خروج
                </button>
                <button 
                  onClick={() => setShowCategoryManager(true)}
                  className="bg-blue-600 px-3 py-1 rounded-lg flex items-center gap-2 text-sm shrink-0"
                >
                  <Layers size={16} /> إدارة الفئات
                </button>
                <button 
                  onClick={() => setEditingProduct({ name: '', price: 0, category_id: categories[0]?.subcategories[0]?.id })}
                  className="bg-amber-500 px-3 py-1 rounded-lg flex items-center gap-2 text-sm shrink-0"
                >
                  <Plus size={16} /> إضافة منتج
                </button>
              </div>
            ) : (
              <button onClick={() => setShowLogin(true)} className="text-neutral-400 hover:text-white shrink-0">
                <Settings size={20} />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            className="fixed inset-0 z-40 bg-black text-white lg:hidden pt-20 px-6"
          >
            <div className="flex flex-col gap-6 text-xl">
              {showInstallButton && (
                <button 
                  onClick={() => {
                    setShowAutoInstallModal(true);
                    setIsMenuOpen(false);
                  }}
                  className="flex items-center gap-3 w-full text-right text-amber-500 font-bold"
                >
                  <Smartphone className="w-6 h-6" />
                  تثبيت التطبيق على الجوال
                </button>
              )}
              <button 
                onClick={() => {
                  setShowShareModal(true);
                  setIsMenuOpen(false);
                }}
                className="flex items-center gap-3 w-full text-right text-white font-bold"
              >
                <Share2 className="w-6 h-6" />
                مشاركة رابط المتجر
              </button>
              {categories.map(cat => (
                <div key={cat.id}>
                  <button 
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      fetchProducts(cat.id);
                      setIsMenuOpen(false);
                    }}
                    className="flex items-center gap-3 w-full text-right"
                  >
                    <CategoryIcon name={cat.name} />
                    {cat.name}
                  </button>
                  <div className="mr-8 mt-2 flex flex-col gap-2 text-sm text-neutral-400">
                    {cat.subcategories.map(sub => (
                      <button 
                        key={sub.id}
                        onClick={() => {
                          setSelectedCategory(sub.id);
                          fetchProducts(sub.id);
                          setIsMenuOpen(false);
                        }}
                        className="flex items-center gap-2 hover:text-amber-500 transition-colors"
                      >
                        <CategoryIcon name={sub.name} className="w-4 h-4" />
                        {sub.name}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Section */}
      <section className="relative bg-black pt-24 pb-20 overflow-hidden">
        {/* Enhanced Background Elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-amber-500/20 rounded-full blur-[150px] animate-pulse"></div>
          <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-amber-600/20 rounded-full blur-[150px] animate-pulse" style={{ animationDelay: '3s' }}></div>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(245,158,11,0.05)_0%,transparent_70%)]"></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 relative">
          <div className="flex flex-col items-center">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 1, ease: "circOut" }}
              className="relative"
            >
              {/* Intense Glow Effect */}
              <div className="absolute -inset-10 bg-amber-500/30 rounded-full blur-[100px] opacity-60 animate-pulse"></div>
              
              <div className="relative z-10">
                <img 
                  src={LOGO_URL} 
                  alt="تاتشي فون للهواتف الذكية ومستلزماتها" 
                  className="w-full max-w-[950px] h-auto object-contain drop-shadow-[0_0_50px_rgba(245,158,11,0.5)] scale-110 md:scale-125"
                  referrerPolicy="no-referrer"
                />
              </div>
            </motion.div>

            <motion.div
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.5 }}
              className="mt-20 text-center relative z-20"
            >
              <div className="inline-flex items-center gap-3 px-6 py-2 rounded-full bg-white/5 border border-white/10 text-amber-500 text-base font-bold mb-8 backdrop-blur-md">
                <Zap size={20} className="animate-bounce text-amber-400" />
                <span className="tracking-wide">أحدث التقنيات العالمية بين يديك في اليمن</span>
              </div>
              
              <h2 className="text-white text-2xl md:text-3xl font-medium mb-10 opacity-80 tracking-tight">
                الجودة، الضمان، وأفضل الأسعار في تعز
              </h2>
              
              <div className="flex flex-wrap justify-center gap-6">
                <button 
                  onClick={() => {
                    const el = document.getElementById('products-grid');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-10 py-5 bg-amber-500 text-black font-black text-lg rounded-2xl hover:bg-amber-400 transition-all shadow-[0_20px_40px_rgba(245,158,11,0.3)] active:scale-95 hover:-translate-y-1"
                >
                  ابدأ التسوق
                </button>
                <a 
                  href="https://wa.me/967734875002"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-10 py-5 bg-white text-black font-black text-lg rounded-2xl hover:bg-neutral-200 transition-all active:scale-95 hover:-translate-y-1"
                >
                  تواصل معنا الآن
                </a>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Featured Categories Section */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h2 className="text-3xl font-black text-black mb-2">تسوق حسب الفئة</h2>
            <p className="text-neutral-500">اختر الفئة التي تبحث عنها للوصول السريع</p>
          </div>
          <div className="hidden md:flex gap-2">
            <div className="w-10 h-10 rounded-full border border-neutral-200 flex items-center justify-center text-neutral-400">
              <ChevronRight className="rotate-180" size={20} />
            </div>
            <div className="w-10 h-10 rounded-full border border-neutral-200 flex items-center justify-center text-neutral-400">
              <ChevronRight size={20} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {categories.map((cat, idx) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.1 }}
              onClick={() => {
                setSelectedCategory(cat.id);
                fetchProducts(cat.id);
                document.getElementById('products-grid')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="group cursor-pointer"
            >
              <div className="relative aspect-[4/5] rounded-[2rem] overflow-hidden mb-4 shadow-lg group-hover:shadow-amber-500/20 transition-all duration-500">
                <img 
                  src={getCategoryImage(cat)} 
                  alt={cat.name}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-60 group-hover:opacity-80 transition-opacity"></div>
                <div className="absolute bottom-6 left-6 right-6">
                  <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center text-black mb-3 shadow-lg transform -translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500">
                    <CategoryIcon name={cat.name} className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-white group-hover:text-amber-500 transition-colors">{cat.name}</h3>
                  <p className="text-white/60 text-sm mt-1">{cat.subcategories.length} أقسام فرعية</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Main Content */}
      <div id="products-grid"></div>
      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Category Filter Pills */}
        <div className="flex gap-2 overflow-x-auto pb-4 mb-8 scrollbar-hide">
          <button 
            onClick={() => {
              setSelectedCategory(null);
              fetchProducts();
            }}
            className={`px-6 py-2 rounded-full whitespace-nowrap transition-all flex items-center gap-2 ${!selectedCategory ? 'bg-amber-500 text-white shadow-md' : 'bg-white text-neutral-600 border border-neutral-200'}`}
          >
            <ShoppingBag className="w-4 h-4" />
            الكل
          </button>
          {categories.flatMap(c => c.subcategories).map(sub => (
            <button 
              key={sub.id}
              onClick={() => {
                setSelectedCategory(sub.id);
                fetchProducts(sub.id);
              }}
              className={`px-6 py-2 rounded-full whitespace-nowrap transition-all flex items-center gap-2 ${selectedCategory === sub.id ? 'bg-amber-500 text-white shadow-md' : 'bg-white text-neutral-600 border border-neutral-200'}`}
            >
              <CategoryIcon name={sub.name} className="w-4 h-4" />
              {sub.name}
            </button>
          ))}
        </div>

        {/* Products Grid */}
        {products.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-[2.5rem] border border-dashed border-neutral-200">
            <ShoppingBag size={48} className="mx-auto text-neutral-300 mb-4" />
            <h3 className="text-xl font-bold text-neutral-600 mb-2">لا توجد منتجات حالياً</h3>
            <p className="text-neutral-400 mb-6">لم يتم العثور على منتجات في هذا القسم</p>
            <button 
              onClick={() => {
                setSelectedCategory(null);
                fetchProducts();
              }}
              className="px-6 py-2 bg-amber-500 text-black font-bold rounded-xl hover:bg-amber-400 transition-all"
            >
              عرض كافة المنتجات
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.map(product => (
            <motion.div 
              layout
              key={product.id}
              className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all border border-neutral-100 group"
            >
              <div className="aspect-square bg-neutral-100 relative overflow-hidden">
                <img 
                  src={product.image_url || `https://picsum.photos/seed/${product.id}/400/400`} 
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  referrerPolicy="no-referrer"
                />
                
                {product.is_out_of_stock === 1 && (
                  <div className="absolute top-2 right-2 bg-red-600 text-white text-[10px] font-bold px-2 py-1 rounded-full z-10">
                    نفذت الكمية
                  </div>
                )}

                {/* Quick View Overlay */}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <button 
                    onClick={() => setShowQuickView(product)}
                    className="bg-white text-black px-4 py-2 rounded-full text-sm font-bold flex items-center gap-2 hover:bg-amber-500 hover:text-white transition-all transform translate-y-4 group-hover:translate-y-0"
                  >
                    <Search size={16} />
                    عرض سريع
                  </button>
                </div>

                {isAdmin && (
                  <div className="absolute top-2 left-2 flex gap-2">
                    <button 
                      onClick={() => setEditingProduct(product)}
                      className="p-2 bg-white/90 rounded-full text-blue-600 hover:bg-blue-600 hover:text-white transition-colors"
                    >
                      <Edit size={16} />
                    </button>
                    <button 
                      onClick={() => handleDeleteProduct(product.id)}
                      className="p-2 bg-white/90 rounded-full text-red-600 hover:bg-red-600 hover:text-white transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}
              </div>
              <div className="p-4">
                <h3 className="font-bold text-lg mb-1">{product.name}</h3>
                <p className="text-neutral-500 text-sm mb-4 line-clamp-2">{product.description}</p>
                <div className="flex items-center justify-between">
                  <span className="text-amber-600 font-bold text-xl">
                    {product.price} <small className="text-xs">ر.س</small>
                  </span>
                  {product.is_out_of_stock === 1 ? (
                    <button 
                      onClick={() => setShowNotifyModal(product)}
                      className="bg-neutral-200 text-neutral-600 px-4 py-2 rounded-xl text-sm hover:bg-neutral-300 transition-colors shadow-sm active:scale-95"
                    >
                      أعلمني عند التوفر
                    </button>
                  ) : (
                    <button 
                      onClick={() => handleAddToCart(product)}
                      className="bg-black text-white px-4 py-2 rounded-xl text-sm hover:bg-amber-500 transition-colors shadow-sm active:scale-95"
                    >
                      إضافة للسلة
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </main>

      {/* Share Store Modal */}
      <AnimatePresence>
        {showShareModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white rounded-[2.5rem] p-8 w-full max-w-md shadow-2xl relative overflow-hidden"
            >
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-bold text-neutral-900">مشاركة المتجر</h2>
                <button 
                  onClick={() => setShowShareModal(false)} 
                  className="p-2 hover:bg-neutral-100 rounded-full transition-colors text-neutral-500"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-4">
                {/* Warning Section */}
                <div className="bg-red-50 p-4 rounded-2xl border border-red-100 flex items-start gap-3">
                  <Shield className="text-red-500 shrink-0 mt-1" size={20} />
                  <div>
                    <h4 className="text-red-900 font-bold text-sm">تنبيه هام جداً</h4>
                    <p className="text-red-700 text-xs leading-relaxed">
                      يرجى مشاركة الرابط الموجود في هذه النافذة فقط. الرابط الموجود في أعلى المتصفح (ais-dev) هو رابط خاص بك ولا يمكن للآخرين فتحه.
                    </p>
                  </div>
                </div>

                {/* Link Copy Section */}
                <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-100">
                  <p className="text-sm text-neutral-500 mb-2">رابط المتجر المباشر للعملاء:</p>
                  <div className="flex items-center gap-2 bg-white p-3 rounded-xl border border-neutral-200">
                    <input 
                      type="text" 
                      readOnly 
                      value="https://ais-pre-5auldmaywi5kwme4jxram7-118477637653.europe-west1.run.app"
                      className="flex-1 bg-transparent border-none outline-none text-sm font-mono text-amber-600 font-bold"
                    />
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText("https://ais-pre-5auldmaywi5kwme4jxram7-118477637653.europe-west1.run.app");
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      }}
                      className="bg-amber-500 text-white px-3 py-1 rounded-lg font-bold text-sm hover:bg-amber-600 transition-colors"
                    >
                      {copied ? "تم!" : "نسخ"}
                    </button>
                  </div>
                </div>

                {/* WhatsApp Share Section */}
                <button 
                  onClick={() => {
                    const text = `مرحباً! تفضل بزيارة متجر تاتشي فون وتصفح أحدث المنتجات: https://ais-pre-5auldmaywi5kwme4jxram7-118477637653.europe-west1.run.app`;
                    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                  }}
                  className="w-full bg-[#25D366] text-white py-4 rounded-2xl font-bold hover:opacity-90 transition-all flex items-center justify-center gap-3 shadow-lg shadow-green-200"
                >
                  <MessageCircle size={24} />
                  مشاركة عبر واتساب
                </button>

                <button 
                  onClick={() => window.open("https://ais-pre-5auldmaywi5kwme4jxram7-118477637653.europe-west1.run.app", "_blank")}
                  className="w-full bg-neutral-100 text-neutral-700 py-3 rounded-xl font-bold hover:bg-neutral-200 transition-colors flex items-center justify-center gap-2"
                >
                  <ExternalLink size={18} />
                  تجربة الرابط بنفسك
                </button>

                {/* Configure App Access Section */}
                <div className="bg-amber-50 p-6 rounded-3xl border border-amber-100">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-amber-500 rounded-2xl flex items-center justify-center text-white">
                      <Monitor size={20} />
                    </div>
                    <div>
                      <h4 className="font-bold text-amber-900">إعدادات الوصول (App Access)</h4>
                      <p className="text-amber-700 text-xs">تثبيت المتجر كتطبيق على الشاشة الرئيسية</p>
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => {
                      setShowShareModal(false);
                      setShowAutoInstallModal(true);
                    }}
                    className="w-full bg-white text-amber-600 border border-amber-200 py-3 rounded-xl font-bold hover:bg-amber-50 transition-all flex items-center justify-center gap-2"
                  >
                    <Smartphone size={18} />
                    عرض خيارات التثبيت
                  </button>
                </div>

                {/* QR Code Section */}
                <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <QrCode className="text-neutral-400" size={20} />
                    <span className="text-sm font-medium">عرض رمز QR للمتجر</span>
                  </div>
                  <button 
                    onClick={() => alert("سيتم توفير رمز QR قريباً!")}
                    className="text-neutral-400 hover:text-black"
                  >
                    <ExternalLink size={18} />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Auto Install Modal */}
      <AnimatePresence>
        {showAutoInstallModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white rounded-[2.5rem] p-8 w-full max-w-md shadow-2xl text-center relative overflow-hidden"
            >
              {/* Decorative background */}
              <div className="absolute top-0 left-0 w-full h-2 bg-amber-500"></div>
              
              <div className="mb-6 flex justify-center">
                <div className="w-24 h-24 rounded-3xl overflow-hidden shadow-xl border-4 border-amber-100">
                  <img src={LOGO_URL} alt="Touchy Phone" className="w-full h-full object-cover" />
                </div>
              </div>

              <h2 className="text-2xl font-black text-black mb-4">ثبّت متجر تاتشي فون على جوالك!</h2>
              <p className="text-neutral-500 mb-8 leading-relaxed">
                للحصول على أفضل تجربة تسوق وأسرع وصول لمنتجاتنا، أضف المتجر إلى شاشتك الرئيسية الآن.
              </p>

              {isIOS ? (
                <div className="space-y-6">
                  <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100 text-right">
                    <p className="text-amber-800 font-bold mb-3 flex items-center gap-2">
                      <Smartphone size={18} />
                      لمستخدمي iPhone:
                    </p>
                    <ol className="text-sm text-amber-900/80 space-y-2 list-decimal list-inside pr-2">
                      <li>اضغط على زر <b>مشاركة (Share)</b> في المتصفح</li>
                      <li>اختر <b>إضافة إلى الشاشة الرئيسية</b></li>
                      <li>اضغط على <b>إضافة (Add)</b> في الزاوية</li>
                    </ol>
                  </div>
                  <button 
                    onClick={() => {
                      setShowAutoInstallModal(false);
                      localStorage.setItem('tatchi_install_prompt_seen', 'true');
                    }}
                    className="w-full py-4 text-neutral-400 font-bold hover:text-black transition-colors"
                  >
                    سأفعل ذلك لاحقاً
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <button 
                    onClick={handleInstallClick}
                    className="w-full bg-amber-500 text-black py-4 rounded-2xl font-black text-lg shadow-lg shadow-amber-500/20 hover:bg-amber-400 transition-all active:scale-95 flex items-center justify-center gap-3"
                  >
                    <Smartphone size={24} />
                    تثبيت الآن مجاناً
                  </button>
                  <button 
                    onClick={() => {
                      setShowAutoInstallModal(false);
                      localStorage.setItem('tatchi_install_prompt_seen', 'true');
                    }}
                    className="w-full py-4 text-neutral-400 font-bold hover:text-black transition-colors"
                  >
                    ليس الآن، شكراً
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Quick View Modal */}
      <AnimatePresence>
        {showQuickView && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-[2.5rem] w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col md:flex-row relative"
            >
              <button 
                onClick={() => setShowQuickView(null)} 
                className="absolute top-4 right-4 z-10 p-2 bg-white/80 backdrop-blur-sm hover:bg-white rounded-full transition-colors text-neutral-500 shadow-sm"
              >
                <X size={24} />
              </button>

              <div className="md:w-1/2 bg-neutral-100">
                <img 
                  src={showQuickView.image_url || `https://picsum.photos/seed/${showQuickView.id}/800/800`} 
                  alt={showQuickView.name}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>

              <div className="md:w-1/2 p-8 md:p-12 flex flex-col justify-center">
                <div className="mb-8">
                  <span className="inline-block px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-bold mb-4">
                    {categories.flatMap(c => c.subcategories).find(s => s.id === showQuickView.category_id)?.name || 'منتج مميز'}
                  </span>
                  <h2 className="text-3xl md:text-4xl font-bold text-neutral-900 mb-4 leading-tight">
                    {showQuickView.name}
                  </h2>
                  <p className="text-neutral-500 text-lg leading-relaxed mb-6">
                    {showQuickView.description || 'لا يوجد وصف متاح لهذا المنتج حالياً.'}
                  </p>
                  <div className="text-amber-600 font-bold text-3xl">
                    {showQuickView.price} <small className="text-sm">ر.س</small>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4">
                  {showQuickView.is_out_of_stock === 1 ? (
                    <button 
                      onClick={() => {
                        setShowNotifyModal(showQuickView);
                        setShowQuickView(null);
                      }}
                      className="flex-1 bg-neutral-200 text-neutral-600 py-4 rounded-2xl font-bold hover:bg-neutral-300 transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2"
                    >
                      <Zap size={20} />
                      أعلمني عند التوفر
                    </button>
                  ) : (
                    <button 
                      onClick={() => {
                        handleAddToCart(showQuickView);
                        setShowQuickView(null);
                      }}
                      className="flex-1 bg-black text-white py-4 rounded-2xl font-bold hover:bg-amber-500 transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2"
                    >
                      <ShoppingBag size={20} />
                      إضافة للسلة
                    </button>
                  )}
                  <a 
                    href={`https://wa.me/967734875002?text=استفسار عن: ${showQuickView.name}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 border-2 border-neutral-200 text-neutral-900 py-4 rounded-2xl font-bold hover:border-amber-500 hover:text-amber-500 transition-all flex items-center justify-center gap-2"
                  >
                    <Smartphone size={20} />
                    استفسار واتساب
                  </a>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Notify Me Modal */}
      <AnimatePresence>
        {showNotifyModal && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-[2rem] p-8 w-full max-w-md shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">أعلمني عند التوفر</h2>
                <button onClick={() => setShowNotifyModal(null)} className="text-neutral-400 hover:text-black">
                  <X />
                </button>
              </div>
              <p className="text-neutral-500 mb-6">سنقوم بإرسال رسالة لك فور توفر منتج <span className="font-bold text-black">{showNotifyModal.name}</span> مجدداً.</p>
              <form onSubmit={handleNotifyRequest} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">رقم الواتساب أو البريد الإلكتروني</label>
                  <input 
                    type="text" 
                    value={notifyContact}
                    onChange={(e) => setNotifyContact(e.target.value)}
                    placeholder="مثال: 734875002"
                    className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:ring-2 focus:ring-amber-500 outline-none"
                    required
                  />
                </div>
                <button type="submit" className="w-full bg-black text-white py-3 rounded-xl font-bold hover:bg-amber-600 transition-colors">
                  تأكيد الطلب
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Admin Notifications Modal */}
      <AnimatePresence>
        {showAdminNotifications && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-[2rem] p-8 w-full max-w-lg shadow-2xl max-h-[80vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-2xl font-bold">طلبات الإخطار</h2>
                  <p className="text-sm text-neutral-500">{showAdminNotifications.name}</p>
                </div>
                <button onClick={() => setShowAdminNotifications(null)} className="text-neutral-400 hover:text-black">
                  <X />
                </button>
              </div>
              
              <div className="space-y-3 mb-8">
                {adminNotifications.length > 0 ? adminNotifications.map(req => (
                  <div key={req.id} className="p-4 bg-neutral-50 rounded-xl border border-neutral-100 flex justify-between items-center">
                    <span className="font-mono">{req.contact_info}</span>
                    <a 
                      href={`https://wa.me/${req.contact_info.replace(/\s/g, '')}?text=بشرى سارة! منتج ${showAdminNotifications.name} متوفر الآن في تاتشي فون.`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-amber-600 text-sm font-bold hover:underline"
                    >
                      إرسال واتساب
                    </a>
                  </div>
                )) : (
                  <p className="text-center py-8 text-neutral-400">لا توجد طلبات إخطار لهذا المنتج.</p>
                )}
              </div>

              {adminNotifications.length > 0 && (
                <button 
                  onClick={() => clearNotifications(showAdminNotifications.id)}
                  className="w-full bg-red-50 text-red-600 py-3 rounded-xl font-bold hover:bg-red-100 transition-colors"
                >
                  مسح جميع الطلبات
                </button>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Purchase Modal */}
      <AnimatePresence>
        {showPurchaseModal && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white rounded-[2.5rem] p-8 w-full max-w-md shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
              
              <div className="flex justify-between items-center mb-8 relative">
                <h2 className="text-2xl font-bold text-neutral-900">إتمام عملية الشراء</h2>
                <button 
                  onClick={() => setShowPurchaseModal(null)} 
                  className="p-2 hover:bg-neutral-100 rounded-full transition-colors text-neutral-500"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-6 relative">
                <div className="bg-neutral-50 p-6 rounded-3xl border border-neutral-100">
                  <p className="text-neutral-500 text-sm mb-2">المنتج المختار:</p>
                  <h3 className="font-bold text-lg text-neutral-900">{showPurchaseModal.product.name}</h3>
                  <p className="text-amber-600 font-bold text-xl mt-1">
                    {showPurchaseModal.product.price} <small className="text-xs">ر.س</small>
                  </p>
                </div>

                <div className="bg-amber-50 p-6 rounded-3xl border border-amber-100">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-amber-500 rounded-2xl flex items-center justify-center text-white">
                      <Zap size={20} />
                    </div>
                    <div>
                      <h4 className="font-bold text-amber-900">بيانات الدفع (الكريمي)</h4>
                      <p className="text-amber-700 text-xs">يرجى تحويل المبلغ للحساب التالي</p>
                    </div>
                  </div>
                  
                  <div className="bg-white p-4 rounded-2xl border border-amber-200 flex items-center justify-between group">
                    <span className="text-xl font-mono font-bold text-neutral-900 tracking-wider select-all">
                      3091263156
                    </span>
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText("3091263156");
                        alert("تم نسخ رقم الحساب");
                      }}
                      className="text-amber-600 hover:text-amber-700 text-sm font-bold"
                    >
                      نسخ
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="text-neutral-500 text-sm text-center">بعد التحويل، يرجى إرسال صورة الإشعار عبر الواتساب</p>
                  <a 
                    href={`https://wa.me/967734875002?text=طلب شراء: ${showPurchaseModal.product.name}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-3 w-full bg-[#25D366] text-white py-4 rounded-2xl font-bold hover:bg-[#128C7E] transition-all shadow-lg hover:shadow-[#25D366]/20 active:scale-[0.98]"
                  >
                    <Smartphone size={20} />
                    تأكيد الطلب عبر الواتساب
                  </a>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Login Modal */}
      <AnimatePresence>
        {showLogin && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">لوحة التحكم</h2>
                <button onClick={() => setShowLogin(false)} className="text-neutral-400 hover:text-black">
                  <X />
                </button>
              </div>
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">اسم المستخدم</label>
                  <input 
                    type="text" 
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:ring-2 focus:ring-amber-500 outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">كلمة المرور</label>
                  <input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:ring-2 focus:ring-amber-500 outline-none"
                    required
                  />
                </div>
                <button type="submit" className="w-full bg-black text-white py-3 rounded-xl font-bold hover:bg-amber-600 transition-colors">
                  دخول
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Admin Category Modal */}
      <AnimatePresence>
        {showCategoryManager && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-8 w-full max-w-4xl shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">إدارة الفئات</h2>
                <button onClick={() => setShowCategoryManager(false)} className="text-neutral-400 hover:text-black">
                  <X />
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Category List */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="font-bold text-neutral-500">الفئات الحالية</h3>
                    <button 
                      onClick={() => setEditingCategory({ name: '', parent_id: null })}
                      className="text-amber-500 font-bold flex items-center gap-1 text-sm"
                    >
                      <Plus size={16} /> إضافة فئة رئيسية
                    </button>
                  </div>
                  <div className="space-y-2">
                    {categories.map(cat => (
                      <div key={cat.id} className="border border-neutral-100 rounded-2xl overflow-hidden">
                        <div className="bg-neutral-50 p-4 flex justify-between items-center">
                          <div className="flex items-center gap-3">
                            {cat.image_url && <img src={cat.image_url} className="w-8 h-8 rounded-lg object-cover" referrerPolicy="no-referrer" />}
                            <span className="font-bold">{cat.name}</span>
                          </div>
                          <div className="flex gap-2">
                            <button onClick={() => setEditingCategory({ ...cat, parent_id: null })} className="p-2 text-blue-600 hover:bg-white rounded-lg transition-colors"><Edit size={16} /></button>
                            <button onClick={() => handleDeleteCategory(cat.id)} className="p-2 text-red-600 hover:bg-white rounded-lg transition-colors"><Trash2 size={16} /></button>
                            <button onClick={() => setEditingCategory({ name: '', parent_id: cat.id })} className="p-2 text-amber-500 hover:bg-white rounded-lg transition-colors"><Plus size={16} /></button>
                          </div>
                        </div>
                        <div className="p-4 space-y-2">
                          {cat.subcategories.map(sub => (
                            <div key={sub.id} className="flex justify-between items-center pl-8 text-sm">
                              <div className="flex items-center gap-2">
                                {sub.image_url && <img src={sub.image_url} className="w-6 h-6 rounded-md object-cover" referrerPolicy="no-referrer" />}
                                <span>{sub.name}</span>
                              </div>
                              <div className="flex gap-1">
                                <button onClick={() => setEditingCategory({ ...sub, parent_id: cat.id })} className="p-1 text-blue-600 hover:bg-neutral-50 rounded-md"><Edit size={14} /></button>
                                <button onClick={() => handleDeleteCategory(sub.id)} className="p-1 text-red-600 hover:bg-neutral-50 rounded-md"><Trash2 size={14} /></button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Edit Form */}
                <div>
                  {editingCategory ? (
                    <div className="bg-neutral-50 p-6 rounded-3xl border border-neutral-100 sticky top-0">
                      <h3 className="font-bold mb-4">{editingCategory.id ? 'تعديل الفئة' : 'إضافة فئة جديدة'}</h3>
                      <form onSubmit={handleSaveCategory} className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium mb-1">اسم الفئة</label>
                          <input 
                            type="text" 
                            value={editingCategory.name || ''}
                            onChange={(e) => setEditingCategory({...editingCategory, name: e.target.value})}
                            className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:ring-2 focus:ring-amber-500 outline-none"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-1">صورة الفئة (أيقونة)</label>
                          <div className="flex flex-col gap-4">
                            {editingCategory.image_url && (
                              <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-neutral-200">
                                <img 
                                  src={editingCategory.image_url} 
                                  alt="Preview" 
                                  className="w-full h-full object-cover"
                                  referrerPolicy="no-referrer"
                                />
                              </div>
                            )}
                            <div className="relative">
                              <input 
                                type="file" 
                                accept="image/*"
                                onChange={(e) => handleImageUpload(e, 'category')}
                                className="hidden"
                                id="category-image-upload"
                              />
                              <label 
                                htmlFor="category-image-upload"
                                className={`flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl border-2 border-dashed border-neutral-300 cursor-pointer hover:border-amber-500 transition-colors ${isUploadingCategory ? 'opacity-50 pointer-events-none' : ''}`}
                              >
                                {isUploadingCategory ? (
                                  <span>جاري الرفع...</span>
                                ) : (
                                  <>
                                    <Plus size={20} />
                                    <span>اختر صورة</span>
                                  </>
                                )}
                              </label>
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button type="submit" className="flex-grow bg-amber-500 text-white py-3 rounded-xl font-bold hover:bg-amber-600 transition-colors">
                            حفظ
                          </button>
                          <button 
                            type="button" 
                            onClick={() => setEditingCategory(null)}
                            className="px-6 bg-neutral-200 text-neutral-700 py-3 rounded-xl font-bold hover:bg-neutral-300 transition-colors"
                          >
                            إلغاء
                          </button>
                        </div>
                      </form>
                    </div>
                  ) : (
                    <div className="h-full flex items-center justify-center text-neutral-400 border-2 border-dashed border-neutral-100 rounded-3xl p-12 text-center">
                      اختر فئة للتعديل أو أضف فئة جديدة من القائمة الجانبية
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Admin Product Modal */}
      <AnimatePresence>
        {editingProduct && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-8 w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">{editingProduct.id ? 'تعديل منتج' : 'إضافة منتج جديد'}</h2>
                <button onClick={() => setEditingProduct(null)} className="text-neutral-400 hover:text-black">
                  <X />
                </button>
              </div>
              <form onSubmit={handleSaveProduct} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">اسم المنتج</label>
                    <input 
                      type="text" 
                      value={editingProduct.name || ''}
                      onChange={(e) => setEditingProduct({...editingProduct, name: e.target.value})}
                      className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:ring-2 focus:ring-amber-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">السعر (ر.س)</label>
                    <input 
                      type="number" 
                      value={editingProduct.price || ''}
                      onChange={(e) => setEditingProduct({...editingProduct, price: parseFloat(e.target.value)})}
                      className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:ring-2 focus:ring-amber-500 outline-none"
                      required
                    />
                  </div>
                </div>
                <div className="flex items-center gap-3 bg-neutral-50 p-4 rounded-xl border border-neutral-100">
                  <input 
                    type="checkbox" 
                    id="is_out_of_stock"
                    checked={editingProduct.is_out_of_stock === 1}
                    onChange={(e) => setEditingProduct({...editingProduct, is_out_of_stock: e.target.checked ? 1 : 0})}
                    className="w-5 h-5 accent-amber-500"
                  />
                  <label htmlFor="is_out_of_stock" className="font-bold text-neutral-700">المنتج نافذ من الكمية</label>
                </div>
                {editingProduct.id && (
                  <button 
                    type="button"
                    onClick={() => {
                      setShowAdminNotifications(editingProduct as Product);
                      fetchAdminNotifications(editingProduct.id!);
                    }}
                    className="w-full bg-neutral-100 text-neutral-700 py-3 rounded-xl font-bold hover:bg-neutral-200 transition-colors flex items-center justify-center gap-2"
                  >
                    <ShoppingBag size={18} />
                    إدارة طلبات الإخطار
                  </button>
                )}
                <div>
                  <label className="block text-sm font-medium mb-1">القسم</label>
                  <select 
                    value={editingProduct.category_id || ''}
                    onChange={(e) => setEditingProduct({...editingProduct, category_id: parseInt(e.target.value)})}
                    className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:ring-2 focus:ring-amber-500 outline-none"
                    required
                  >
                    {categories.flatMap(c => c.subcategories).map(sub => (
                      <option key={sub.id} value={sub.id}>{sub.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">صورة المنتج</label>
                  <div className="flex flex-col gap-4">
                    {editingProduct.image_url && (
                      <div className="relative w-32 h-32 rounded-xl overflow-hidden border border-neutral-200">
                        <img 
                          src={editingProduct.image_url} 
                          alt="Preview" 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    )}
                    <div className="relative">
                      <input 
                        type="file" 
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                        id="product-image-upload"
                      />
                      <label 
                        htmlFor="product-image-upload"
                        className={`flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl border-2 border-dashed border-neutral-300 cursor-pointer hover:border-amber-500 transition-colors ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}
                      >
                        {isUploading ? (
                          <span>جاري الرفع...</span>
                        ) : (
                          <>
                            <Plus size={20} />
                            <span>اختر صورة من المعرض</span>
                          </>
                        )}
                      </label>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">الوصف</label>
                  <textarea 
                    value={editingProduct.description || ''}
                    onChange={(e) => setEditingProduct({...editingProduct, description: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:ring-2 focus:ring-amber-500 outline-none h-32"
                  ></textarea>
                </div>
                <button type="submit" className="w-full bg-amber-500 text-white py-3 rounded-xl font-bold hover:bg-amber-600 transition-colors">
                  حفظ المنتج
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="bg-neutral-900 text-white py-12 mt-20">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-12">
          <div>
            <img src={LOGO_URL} alt="تاتشي فون" className="h-12 mb-6" referrerPolicy="no-referrer" />
            <p className="text-neutral-400">وجهتك الأولى لأحدث الهواتف الذكية ومستلزماتها في اليمن.</p>
          </div>
          <div>
            <h4 className="font-bold text-lg mb-6">الأقسام</h4>
            <ul className="space-y-3 text-neutral-400">
              {categories.map(cat => (
                <li key={cat.id}>
                  <button onClick={() => {setSelectedCategory(cat.id); fetchProducts(cat.id); window.scrollTo(0,0);}} className="hover:text-amber-500">
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-lg mb-6">تواصل معنا</h4>
            <p className="text-neutral-400 mb-2">اليمن</p>
            <a 
              href="https://wa.me/967734875002" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-amber-500 font-bold mb-2 block hover:text-amber-400 transition-colors" 
              dir="ltr"
            >
              +967 734 875 002
            </a>
            <div className="text-neutral-400 text-sm mb-6 space-y-1">
              <p>اليمن _ تعز</p>
              <p>المسبح _ اسفل معهد جلوبل - أمام السوق الحر</p>
            </div>
            <div className="flex gap-4">
              {/* Social placeholders */}
              <div className="w-10 h-10 rounded-full bg-neutral-800 flex items-center justify-center hover:bg-amber-500 transition-colors cursor-pointer">
                <Smartphone size={20} />
              </div>
              <div className="w-10 h-10 rounded-full bg-neutral-800 flex items-center justify-center hover:bg-amber-500 transition-colors cursor-pointer">
                <ShoppingBag size={20} />
              </div>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 mt-12 pt-8 border-t border-neutral-800 text-center text-neutral-500 text-sm">
          &copy; {new Date().getFullYear()} تاتشي فون. جميع الحقوق محفوظة.
        </div>
      </footer>
    </div>
  );
}
