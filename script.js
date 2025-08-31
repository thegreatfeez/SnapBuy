
const state = {
    products: [],
    categories: [],
    cart: [],
    currentProduct: null,
    currentFilter: 'all'
};

const config = {
    api: {
        platzi: 'https://api.escuelajs.co/api/v1/products',
        fakeStore: 'https://fakestoreapi.com/products'
    },
    fallbackProducts: [
        {
            id: 1, title: "Premium Wireless Headphones", price: 99.99,
            description: "High-quality wireless headphones with noise cancellation",
            category: "electronics", image: "https://via.placeholder.com/300x300/667eea/ffffff?text=Headphones",
            rating: { rate: 4.5, count: 120 }
        },
        {
            id: 2, title: "Designer T-Shirt", price: 29.99,
            description: "Comfortable cotton t-shirt with modern design",
            category: "men's clothing", image: "https://via.placeholder.com/300x300/764ba2/ffffff?text=T-Shirt",
            rating: { rate: 4.2, count: 85 }
        }
    ]
};


const utils = {
    formatPrice: price => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price),
    validateEmail: email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
    debounce: (func, wait) => {
        let timeout;
        return (...args) => {
            clearTimeout(timeout);
            timeout = setTimeout(() => func(...args), wait);
        };
    },
    generateStars: rating => {
        const fullStars = Math.floor(rating);
        const hasHalfStar = rating % 1 !== 0;
        let stars = '<i class="fas fa-star"></i>'.repeat(fullStars);
        if (hasHalfStar) stars += '<i class="fas fa-star-half-alt"></i>';
        stars += '<i class="far fa-star"></i>'.repeat(5 - Math.ceil(rating));
        return stars;
    },
    showNotification: message => {
        const notification = document.createElement('div');
        notification.className = 'fixed top-20 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50';
        notification.innerHTML = `<i class="fas fa-check-circle mr-2"></i>${message}`;
        document.body.appendChild(notification);
        setTimeout(() => notification.remove(), 3000);
    },
    getImageUrl: image => Array.isArray(image) ? image[0] : image
};


const productManager = {
    async load() {
        try {
            const [platziRes, fakeStoreRes] = await Promise.all([
                fetch(config.api.platzi),
                fetch(config.api.fakeStore)
            ]);
            
            const [platziProducts, fakeStoreProducts] = await Promise.all([
                platziRes.json(),
                fakeStoreRes.json()
            ]);
            
            const normalizedPlatziProducts = platziProducts.map(p => ({
                id: p.id + 1000,
                title: p.title,
                price: p.price,
                description: p.description,
                category: p.category?.name || 'miscellaneous',
                image: p.images?.[0] || 'https://via.placeholder.com/300x300/667eea/ffffff?text=Product',
                rating: { rate: Math.random() * 2 + 3, count: Math.floor(Math.random() * 200) + 50 }
            }));
            
            state.products = [...fakeStoreProducts, ...normalizedPlatziProducts];
        } catch (error) {
            console.error('Error loading products:', error);
            state.products = config.fallbackProducts;
        }
        
        this.displayFeatured();
        this.displayAll();
    },

    createCard(product, isNew = false) {
        return `
            <div class="product-card bg-white rounded-xl shadow-lg overflow-hidden cursor-pointer fade-in" onclick="productManager.view(${product.id})">
                <div class="relative overflow-hidden">
                    <img src="${utils.getImageUrl(product.image)}" alt="${product.title}" 
                         class="w-full h-64 object-cover transform hover:scale-110 transition-transform duration-300"
                         onerror="this.src='https://via.placeholder.com/300x300/667eea/ffffff?text=Product'">
                    <div class="absolute top-4 ${isNew ? 'right-4' : 'left-4'}">
                        <span class="bg-${isNew ? 'green' : 'purple'}-500 text-white px-2 py-1 rounded-full text-xs font-semibold ${isNew ? '' : 'capitalize'}">
                            ${isNew ? 'New' : product.category}
                        </span>
                    </div>
                </div>
                <div class="p-6">
                    <h3 class="text-lg font-semibold text-gray-800 mb-2 line-clamp-2">${product.title}</h3>
                    <div class="flex items-center mb-3">
                        <div class="flex text-yellow-400">${utils.generateStars(product.rating?.rate || 4)}</div>
                        <span class="text-gray-500 text-sm ml-2">(${product.rating?.count || 0})</span>
                    </div>
                    <div class="flex items-center justify-between">
                        <span class="text-2xl font-bold text-purple-600">${utils.formatPrice(product.price)}</span>
                        <button onclick="event.stopPropagation(); cartManager.add(${product.id})" 
                                class="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors">
                            <i class="fas fa-cart-plus"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    },

    displayFeatured() {
        const container = document.getElementById('featured-products');
        if (!container) return;
        container.innerHTML = state.products.slice(0, 8).map(p => this.createCard(p, true)).join('');
    },

    displayAll() {
        const container = document.getElementById('all-products');
        if (!container) return;
        
        const filtered = state.currentFilter === 'all' 
            ? state.products 
            : state.products.filter(p => p.category === state.currentFilter);
        
        container.innerHTML = filtered.map(p => this.createCard(p)).join('');
    },

    view(productId) {
        state.currentProduct = state.products.find(p => p.id === productId);
        if (!state.currentProduct) return;
        
        const container = document.getElementById('product-details');
        if (!container) return;
        
        const product = state.currentProduct;
        const imageUrl = utils.getImageUrl(product.image);
        
        container.innerHTML = `
            <div class="space-y-6">
                <div class="aspect-square bg-gray-100 rounded-xl overflow-hidden">
                    <img src="${imageUrl}" alt="${product.title}" class="w-full h-full object-cover">
                </div>
                <div class="grid grid-cols-4 gap-4">
                    ${Array(4).fill(0).map((_, i) => `
                        <img src="${imageUrl}" class="aspect-square object-cover rounded-lg border ${i === 0 ? 'border-purple-500' : 'border-gray-300 opacity-70'} cursor-pointer">
                    `).join('')}
                </div>
            </div>
            
            <div class="space-y-6">
                <div>
                    <span class="bg-purple-100 text-purple-600 px-3 py-1 rounded-full text-sm font-medium capitalize">${product.category}</span>
                    <h1 class="text-3xl font-bold text-gray-800 mt-4 mb-4">${product.title}</h1>
                    <div class="flex items-center mb-6">
                        <div class="flex text-yellow-400 text-lg">${utils.generateStars(product.rating?.rate || 4)}</div>
                        <span class="text-gray-500 ml-2">(${product.rating?.count || 0} reviews)</span>
                    </div>
                </div>
                
                <div class="text-4xl font-bold text-purple-600 mb-6">${utils.formatPrice(product.price)}</div>
                <div class="prose text-gray-600 mb-8"><p>${product.description}</p></div>
                
                <div class="space-y-4">
                    <div>
                        <label class="block text-gray-700 font-medium mb-2">Quantity</label>
                        <div class="flex items-center space-x-4">
                            <button onclick="this.nextElementSibling.textContent = Math.max(1, parseInt(this.nextElementSibling.textContent) - 1)" 
                                    class="w-10 h-10 bg-gray-200 rounded-lg flex items-center justify-center hover:bg-gray-300 transition-colors">
                                <i class="fas fa-minus"></i>
                            </button>
                            <span class="text-xl font-semibold">1</span>
                            <button onclick="this.previousElementSibling.textContent = parseInt(this.previousElementSibling.textContent) + 1" 
                                    class="w-10 h-10 bg-gray-200 rounded-lg flex items-center justify-center hover:bg-gray-300 transition-colors">
                                <i class="fas fa-plus"></i>
                            </button>
                        </div>
                    </div>
                    
                    <button onclick="cartManager.add(${product.id}, parseInt(this.closest('.space-y-4').querySelector('span.text-xl').textContent))" 
                            class="w-full bg-purple-600 text-white py-4 rounded-lg font-semibold text-lg hover:bg-purple-700 transition-all transform hover:scale-105 mb-4">
                        <i class="fas fa-cart-plus mr-2"></i>Add to Cart
                    </button>
                    
                    <div class="grid grid-cols-2 gap-4">
                        <button onclick="utils.showNotification('Added to wishlist!')" 
                                class="border border-purple-600 text-purple-600 py-3 rounded-lg font-semibold hover:bg-purple-50 transition-colors">
                            <i class="fas fa-heart mr-2"></i>Wishlist
                        </button>
                        <button onclick="navigator.clipboard.writeText(window.location.href).then(() => utils.showNotification('Link copied!'))" 
                                class="border border-gray-300 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-50 transition-colors">
                            <i class="fas fa-share-alt mr-2"></i>Share
                        </button>
                    </div>
                </div>
                
                <div class="bg-gray-50 rounded-xl p-6 space-y-4">
                    ${[
                        { icon: 'truck', text: 'Free shipping on orders over $50' },
                        { icon: 'undo', text: '30-day return policy' },
                        { icon: 'shield-alt', text: 'Secure payment guaranteed' }
                    ].map(item => `
                        <div class="flex items-center space-x-3">
                            <i class="fas fa-${item.icon} text-purple-500"></i>
                            <span class="text-gray-700">${item.text}</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
        
        pageManager.show('product');
    },

    filter(category) {
        state.currentFilter = category;
        
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.className = 'filter-btn bg-gray-200 text-gray-700 px-6 py-2 rounded-full font-medium hover:bg-gray-300 transition-colors';
        });
        
        event.target.className = 'filter-btn bg-purple-600 text-white px-6 py-2 rounded-full font-medium hover:bg-purple-700 transition-colors';
        
        this.displayAll();
    },

    search(term) {
        if (!term.trim()) {
            this.displayAll();
            return;
        }
        
        const filtered = state.products.filter(p => 
            p.title.toLowerCase().includes(term.toLowerCase()) ||
            p.description.toLowerCase().includes(term.toLowerCase()) ||
            p.category.toLowerCase().includes(term.toLowerCase())
        );
        
        const container = document.getElementById('all-products');
        if (!container) return;
        
        container.innerHTML = filtered.length === 0 
            ? '<div class="col-span-full text-center py-12"><i class="fas fa-search text-6xl text-gray-300 mb-4"></i><h3 class="text-2xl font-bold text-gray-600 mb-2">No products found</h3><p class="text-gray-500">Try different keywords</p></div>'
            : filtered.map(p => this.createCard(p)).join('');
    }
};


const cartManager = {
    add(productId, quantity = 1) {
        const product = state.products.find(p => p.id === productId);
        if (!product) return;
        
        const existingItem = state.cart.find(item => item.id === productId);
        
        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            state.cart.push({ ...product, quantity });
        }
        
        this.updateCount();
        utils.showNotification(`${product.title} added to cart!`);
    },

    updateQuantity(productId, change) {
        const item = state.cart.find(item => item.id === productId);
        if (!item) return;
        
        item.quantity += change;
        
        if (item.quantity <= 0) {
            this.remove(productId);
            return;
        }
        
        this.updateCount();
        this.display();
    },

    remove(productId) {
        state.cart = state.cart.filter(item => item.id !== productId);
        this.updateCount();
        this.display();
        utils.showNotification('Item removed from cart');
    },

    updateCount() {
        const count = state.cart.reduce((total, item) => total + item.quantity, 0);
        const element = document.getElementById('cart-count');
        if (element) element.textContent = count;
    },

    getTotals() {
        const subtotal = state.cart.reduce((total, item) => total + (item.price * item.quantity), 0);
        const tax = subtotal * 0.08;
        const shipping = subtotal > 50 ? 0 : 9.99;
        const total = subtotal + tax + shipping;
        
        return { subtotal, tax, shipping, total };
    },

    updateTotals() {
        const { subtotal, tax, shipping, total } = this.getTotals();
        
        const elements = {
            'cart-subtotal': subtotal,
            'cart-total': total,
            'checkout-subtotal': subtotal,
            'checkout-tax': tax,
            'checkout-shipping': shipping === 0 ? 'Free' : shipping,
            'checkout-total': total
        };
        
        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = typeof value === 'number' ? utils.formatPrice(value) : value;
            }
        });
    },

    display() {
        const container = document.getElementById('cart-items');
        if (!container) return;
        
        if (state.cart.length === 0) {
            container.innerHTML = `
                <div class="text-center py-12">
                    <i class="fas fa-shopping-cart text-6xl text-gray-300 mb-4"></i>
                    <h3 class="text-2xl font-bold text-gray-600 mb-2">Your cart is empty</h3>
                    <p class="text-gray-500 mb-6">Add some products to get started</p>
                    <button onclick="pageManager.show('shop')" class="bg-purple-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-purple-700 transition-colors">
                        Continue Shopping
                    </button>
                </div>
            `;
            this.updateTotals();
            return;
        }
        
        container.innerHTML = state.cart.map(item => `
            <div class="cart-item bg-white rounded-xl shadow-md p-6">
                <div class="flex items-center space-x-6">
                    <img src="${utils.getImageUrl(item.image)}" alt="${item.title}" class="w-20 h-20 object-cover rounded-lg">
                    
                    <div class="flex-1">
                        <h3 class="text-lg font-semibold text-gray-800 mb-1">${item.title}</h3>
                        <p class="text-gray-500 text-sm">${item.category}</p>
                        <span class="text-xl font-bold text-purple-600">${utils.formatPrice(item.price)}</span>
                    </div>
                    
                    <div class="flex items-center space-x-3">
                        <button onclick="cartManager.updateQuantity(${item.id}, -1)" class="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center hover:bg-gray-300 transition-colors">
                            <i class="fas fa-minus text-sm"></i>
                        </button>
                        <span class="w-8 text-center font-semibold">${item.quantity}</span>
                        <button onclick="cartManager.updateQuantity(${item.id}, 1)" class="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center hover:bg-gray-300 transition-colors">
                            <i class="fas fa-plus text-sm"></i>
                        </button>
                    </div>
                    
                    <div class="text-right">
                        <div class="text-lg font-bold text-gray-800 mb-2">${utils.formatPrice(item.price * item.quantity)}</div>
                        <button onclick="cartManager.remove(${item.id})" class="text-red-500 hover:text-red-700 transition-colors">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
        
        this.updateTotals();
    },

    displayCheckout() {
        const container = document.getElementById('checkout-items');
        if (!container) return;
        
        container.innerHTML = state.cart.map(item => `
            <div class="flex items-center space-x-4 py-4 border-b border-gray-200">
                <img src="${utils.getImageUrl(item.image)}" alt="${item.title}" class="w-16 h-16 object-cover rounded-lg">
                <div class="flex-1">
                    <h4 class="font-semibold text-gray-800">${item.title}</h4>
                    <p class="text-gray-500 text-sm">Qty: ${item.quantity}</p>
                </div>
                <span class="font-semibold text-gray-800">${utils.formatPrice(item.price * item.quantity)}</span>
            </div>
        `).join('');
        
        this.updateTotals();
    }
};


const pageManager = {
    show(pageName) {
        document.querySelectorAll('.page').forEach(page => page.classList.add('hidden'));
        
        const targetPage = document.getElementById(`${pageName}-page`);
        if (targetPage) {
            targetPage.classList.remove('hidden');
            
            
            switch(pageName) {
                case 'cart':
                    cartManager.display();
                    break;
                case 'checkout':
                    cartManager.displayCheckout();
                    break;
            }
            
            
            setTimeout(() => {
                targetPage.querySelectorAll('.fade-in').forEach((el, index) => {
                    setTimeout(() => el.classList.add('visible'), index * 100);
                });
            }, 50);
        }
        
        this.closeMobileMenu();
    },

    closeMobileMenu() {
        const menu = document.getElementById('mobile-menu');
        if (menu) menu.classList.remove('open');
    }
};


const orderManager = {
    place() {
        const form = document.getElementById('checkout-form');
        if (!form || !form.checkValidity()) {
            if (form) form.reportValidity();
            return;
        }
        
        if (state.cart.length === 0) {
            utils.showNotification('Your cart is empty!');
            return;
        }
        
        const button = event.target;
        const originalText = button.innerHTML;
        button.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Processing...';
        button.disabled = true;
        
        setTimeout(() => {
            document.getElementById('success-modal').classList.remove('hidden');
            state.cart = [];
            cartManager.updateCount();
            button.innerHTML = originalText;
            button.disabled = false;
        }, 2000);
    },

    closeSuccessModal() {
        const modal = document.getElementById('success-modal');
        if (modal) modal.classList.add('hidden');
        pageManager.show('home');
    }
};


const eventHandlers = {
    setupMobileMenu() {
        const btn = document.getElementById('mobile-menu-btn');
        const menu = document.getElementById('mobile-menu');
        
        if (btn && menu) {
            btn.addEventListener('click', () => menu.classList.toggle('open'));
            
            document.addEventListener('click', (e) => {
                if (!btn.contains(e.target) && !menu.contains(e.target)) {
                    menu.classList.remove('open');
                }
            });
        }
    },

    setupSearch() {
        const searchInputs = document.querySelectorAll('input[placeholder="Search products..."]');
        const debouncedSearch = utils.debounce(productManager.search.bind(productManager), 300);
        
        searchInputs.forEach(input => {
            input.addEventListener('input', (e) => debouncedSearch(e.target.value));
        });
    },

    setupCheckoutForm() {
        const sameAsBilling = document.getElementById('same-as-billing');
        const shippingForm = document.getElementById('shipping-form');
        
        if (sameAsBilling && shippingForm) {
            sameAsBilling.addEventListener('change', function() {
                shippingForm.style.display = this.checked ? 'none' : 'block';
            });
        }
        
        const form = document.getElementById('checkout-form');
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                orderManager.place();
            });
        }
    },

    setupCategoryCards() {
        const categoryMap = {
            'electronics': 'electronics',
            'fashion': "men's clothing",
            'home': 'furniture',
            'sports': 'jewelery'
        };
        
        document.querySelectorAll('.category-card').forEach(card => {
            card.addEventListener('click', function() {
                const categoryName = this.querySelector('h3').textContent.toLowerCase();
                const mappedCategory = Object.entries(categoryMap)
                    .find(([key]) => categoryName.includes(key))?.[1] || 'all';
                
                state.currentFilter = mappedCategory;
                pageManager.show('shop');
                setTimeout(() => productManager.displayAll(), 100);
            });
        });
    },

    initializeAnimations() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                }
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
        
        document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));
    }
};


window.showPage = pageManager.show.bind(pageManager);
window.filterProducts = productManager.filter.bind(productManager);
window.viewProduct = productManager.view.bind(productManager);
window.addToCart = cartManager.add.bind(cartManager);
window.placeOrder = orderManager.place.bind(orderManager);
window.closeSuccessModal = orderManager.closeSuccessModal.bind(orderManager);

document.addEventListener('DOMContentLoaded', async function() {
    await productManager.load();
    cartManager.updateCount();
    
    Object.values(eventHandlers).forEach(handler => handler());
    
   
    setTimeout(() => {
        const spinner = document.getElementById('loading-spinner');
        if (spinner) spinner.classList.add('hidden');
    }, 1000);
    
   
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            orderManager.closeSuccessModal();
            pageManager.closeMobileMenu();
        }
    });
    
   
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });
});