const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const elements = {
    results: document.querySelector('#catalog-results'),
    count: document.querySelector('#result-count'),
    categories: document.querySelector('#categories'),
    categoryError: document.querySelector('#category-error'),
    filters: document.querySelector('#filters'),
    filterForm: document.querySelector('#filter-form'),
    genre: document.querySelector('#genre'),
    sort: document.querySelector('#product-sort'),
    modal: document.querySelector('#store-modal'),
    modalContent: document.querySelector('#modal-content'),
    cartDialog: document.querySelector('#cart-dialog'),
    cartContent: document.querySelector('#cart-content'),
    cartCount: document.querySelector('#cart-count'),
    toast: document.querySelector('#toasts')
};

let products = [];
let categories = [];
let category = '';
let filters = {};
let catalogRequest;
let photosReady;
let noticeTimer;
let modalRevision = 0;
let authRequest;
let nextAfterLogin;
let cart = null;
let cartBusy = false;
let cartError = '';
let placedOrder = null;

async function loadCategories() {
    elements.categoryError.hidden = true;
    try {
        categories = await categoryService.getAllCategories();
        elements.categories.replaceChildren(
            categoryButton('', 'All products'),
            ...categories.map(item => categoryButton(String(item.categoryId), item.name))
        );
    } catch {
        elements.categoryError.hidden = false;
    }
}

function categoryButton(value, label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'category-button';
    button.dataset.category = value;
    button.setAttribute('aria-pressed', String(value === category));
    button.textContent = label;
    return button;
}

function renderGenres(items) {
    const current = elements.genre.value;
    const genres = [...new Set(items.map(product => product.subCategory).filter(Boolean))].sort();
    elements.genre.replaceChildren(
        new Option('All genres & types', ''),
        ...genres.map(genre => new Option(genre, genre))
    );
    elements.genre.value = genres.includes(current) ? current : '';
}

function catalogState(message, action, label) {
    observeCatalogCards(null);
    const panel = document.createElement('div');
    panel.className = 'state-panel';
    const text = document.createElement('p');
    text.textContent = message;
    panel.append(text);
    if (action) {
        const button = document.createElement('button');
        button.className = 'btn btn-outline-light';
        button.type = 'button';
        button.dataset.action = action;
        button.textContent = label;
        panel.append(button);
    }
    elements.results.replaceChildren(panel);
}

async function loadProducts() {
    catalogRequest?.abort();
    const request = new AbortController();
    catalogRequest = request;
    const params = { ...filters };
    if (category) params.cat = category;

    elements.results.setAttribute('aria-busy', 'true');
    elements.count.textContent = 'Loading products…';
    try {
        const [items] = await Promise.all([productService.search(params, request.signal), photosReady]);
        if (request.signal.aborted) return;

        products = items;
        if (!Object.keys(params).length) renderGenres(items);
        renderProducts();
    } catch {
        if (request.signal.aborted) return;

        products = [];
        elements.count.textContent = 'Catalog unavailable';
        catalogState('We couldn’t load the catalog. Check that the store API is running.', 'retry-catalog', 'Try again');
    } finally {
        if (catalogRequest === request) elements.results.setAttribute('aria-busy', 'false');
    }
}

function productView(product, index = 0) {
    const categoryName = categories.find(item => item.categoryId === product.categoryId)?.name;
    return {
        ...product,
        image: productService.imageFor(product.imageUrl),
        coverFrame: productService.coverFrameFor(product.imageUrl),
        priceLabel: currency.format(product.price),
        type: product.subCategory || categoryName,
        inStock: product.stock > 0,
        loading: index < 4 ? 'eager' : 'lazy'
    };
}

function renderProducts() {
    if (!products.length) {
        elements.count.textContent = '0 products';
        catalogState('No products match these filters.', 'reset-filters', 'Reset filters');
        return;
    }

    const sorters = {
        featured: (a, b) => Number(b.featured) - Number(a.featured),
        'price-asc': (a, b) => a.price - b.price,
        'price-desc': (a, b) => b.price - a.price,
        name: (a, b) => a.name.localeCompare(b.name)
    };
    const sorted = [...products].sort(sorters[elements.sort.value]);
    const count = products.length;
    elements.count.textContent = `${count} ${count === 1 ? 'product' : 'products'}`;
    templateBuilder.render('product', { products: sorted.map(productView) }, elements.results);
    observeCatalogCards(elements.results);
}

function selectCategory(value) {
    category = value;
    for (const button of elements.categories.querySelectorAll('[data-category]')) {
        button.setAttribute('aria-pressed', String(button.dataset.category === value));
    }
    loadProducts();
}

function applyFilters() {
    const min = elements.filterForm.elements.minPrice.value;
    const max = elements.filterForm.elements.maxPrice.value;
    if (min && max && Number(min) > Number(max)) {
        const input = elements.filterForm.elements.maxPrice;
        input.setCustomValidity('Enter a maximum price at least as high as the minimum.');
        input.reportValidity();
        return;
    }

    filters = {};
    if (min !== '') filters.minPrice = min;
    if (max !== '') filters.maxPrice = max;
    if (elements.genre.value) filters.subCategory = elements.genre.value;
    loadProducts();
}

function resetFilters() {
    elements.filterForm.reset();
    elements.filterForm.elements.maxPrice.setCustomValidity('');
    filters = {};
    selectCategory('');
}

function notify(message, kind = 'success') {
    clearTimeout(noticeTimer);
    window.gsap?.killTweensOf(elements.toast);
    elements.toast.className = `toasts toast-${kind}`;
    elements.toast.textContent = message;
    animateFrom(elements.toast, {
        from: { y: 10, opacity: 0 },
        to: { y: 0, opacity: 1, duration: 0.24, ease: 'power2.out' }
    });
    noticeTimer = setTimeout(() => {
        if (window.gsap && !reducedMotion.matches) {
            gsap.to(elements.toast, {
                opacity: 0, y: 6, duration: 0.18, clearProps: 'transform,opacity',
                onComplete: () => elements.toast.replaceChildren()
            });
        } else {
            elements.toast.replaceChildren();
        }
    }, 3400);
}

function formFeedback(form, message) {
    const feedback = form.querySelector('.form-feedback');
    feedback.textContent = message;
    feedback.hidden = !message;
}

function updateAccount() {
    const loggedIn = userService.isLoggedIn();
    document.querySelector('#sign-in').hidden = loggedIn;
    document.querySelector('#sign-out').hidden = !loggedIn;
    const account = document.querySelector('#account');
    account.hidden = !loggedIn;
    account.title = loggedIn ? `Signed in as ${userService.currentUser.username}` : '';
    updateCartCount();
}

function showModal(template, data) {
    templateBuilder.render(template, data, elements.modalContent);
    openDialog(elements.modal);
}

function showLogin(message, afterLogin, username = '') {
    nextAfterLogin = afterLogin;
    ++modalRevision;
    showModal('login-form', { message, username });
    document.querySelector(username ? '#password' : '#username').focus();
}

async function submitLogin(form) {
    if (authRequest) return;
    const request = new AbortController();
    authRequest = request;
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    submit.textContent = 'Signing in…';
    formFeedback(form, '');
    try {
        const fields = new FormData(form);
        await userService.login(fields.get('username').trim(), fields.get('password'), request.signal);
        if (request.signal.aborted) return;

        const next = nextAfterLogin;
        updateAccount();
        closeDialog(elements.modal, true);
        document.querySelector('#account').focus();
        notify('Signed in.');
        if (next) next();
        if (!cartBusy) await refreshCart();
    } catch (error) {
        if (!request.signal.aborted) {
            const message = error.response?.status === 401
                ? 'Check your username and password.'
                : 'Sign-in is unavailable. Please try again.';
            formFeedback(form, message);
        }
    } finally {
        if (authRequest === request) authRequest = null;
        submit.disabled = false;
        submit.textContent = 'Sign in';
    }
}

function showRegistration() {
    if (authRequest) return;
    showModal('register-form', {});
    document.querySelector('#register-username').focus();
}

async function submitRegistration(form) {
    if (authRequest) return;

    const { username, password, confirmPassword } = Object.fromEntries(new FormData(form));
    const accountName = username.trim();
    if (!accountName) {
        formFeedback(form, 'Enter a username.');
        return;
    }
    if (password !== confirmPassword) {
        formFeedback(form, 'Your passwords do not match.');
        return;
    }

    const request = new AbortController();
    authRequest = request;
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    submit.textContent = 'Creating account…';
    formFeedback(form, '');
    try {
        await userService.register(accountName, password, confirmPassword, request.signal);
        if (!request.signal.aborted) {
            showLogin('Account created. Sign in to continue.', nextAfterLogin, accountName);
        }
    } catch (error) {
        if (!request.signal.aborted) {
            const message = error.response?.status === 400
                ? 'This username is unavailable. Try another username or sign in.'
                : 'We couldn’t create your account. Please try again.';
            formFeedback(form, message);
        }
    } finally {
        if (authRequest === request) authRequest = null;
        submit.disabled = false;
        submit.textContent = 'Create account';
    }
}

function clearSession(message, removeStoredUser = true) {
    userService.logout(removeStoredUser);
    authRequest?.abort();
    authRequest = null;
    nextAfterLogin = undefined;
    ++modalRevision;
    closeDialog(elements.modal, true);
    closeDialog(elements.cartDialog, true);
    elements.modalContent.replaceChildren();
    elements.cartContent.replaceChildren();
    elements.cartContent.removeAttribute('aria-busy');
    cart = null;
    cartBusy = false;
    cartError = '';
    placedOrder = null;
    updateAccount();
    document.querySelector('#sign-in').focus();
    notify(message);
}

const profileFields = [
    { name: 'firstName', label: 'First name', autocomplete: 'given-name', length: 50 },
    { name: 'lastName', label: 'Last name', autocomplete: 'family-name', length: 50 },
    { name: 'email', label: 'Email', type: 'email', autocomplete: 'email', length: 200 },
    { name: 'phone', label: 'Phone', type: 'tel', autocomplete: 'tel', length: 20 },
    { name: 'address', label: 'Street address', autocomplete: 'street-address', length: 200, layout: 'full-width' },
    { name: 'city', label: 'City', autocomplete: 'address-level2', length: 50 },
    { name: 'state', label: 'State / region', autocomplete: 'address-level1', length: 50 },
    { name: 'zip', label: 'ZIP / postal code', autocomplete: 'postal-code', length: 20 }
];

async function showProfile() {
    const revision = ++modalRevision;
    showModal('profile', { loading: true });
    document.querySelector('#modal-title').focus();
    try {
        const data = await profileService.loadProfile();
        if (modalRevision !== revision || !elements.modal.open) return;

        const fields = profileFields.map(field => ({ type: 'text', ...field, value: data[field.name] }));
        showModal('profile', { profile: { fields } });
        document.querySelector('#modal-title').focus();
    } catch {
        if (modalRevision === revision && elements.modal.open) {
            showModal('profile', { error: 'We couldn’t load your profile. Please try again.' });
            document.querySelector('#modal-title').focus();
        }
    }
}

async function saveProfile(form) {
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    submit.textContent = 'Saving…';
    formFeedback(form, '');
    try {
        const payload = Object.fromEntries(new FormData(form));
        await profileService.updateProfile(payload);
        if (form.isConnected) {
            closeDialog(elements.modal);
            notify('Profile saved.');
        }
    } catch {
        if (form.isConnected) formFeedback(form, 'We couldn’t save your profile. Please try again.');
    } finally {
        submit.disabled = false;
        submit.textContent = 'Save profile';
    }
}

function updateCartCount() {
    const count = cart ? Object.values(cart.items).reduce((total, item) => total + item.quantity, 0) : null;
    const unknown = count === null && userService.isLoggedIn();
    elements.cartCount.textContent = unknown ? '–' : String(count ?? 0);
    elements.cartCount.setAttribute('aria-label', unknown ? 'Loading cart' : `${count ?? 0} items`);
}

function renderCart(focus) {
    if (!elements.cartDialog.open) return;

    const items = cart ? Object.values(cart.items).map(item => ({
        id: item.product.productId,
        name: item.product.name,
        image: productService.imageFor(item.product.imageUrl),
        quantity: item.quantity,
        atMinimum: item.quantity === 1,
        lineTotal: currency.format(item.lineTotal)
    })) : [];
    const hasItems = items.length > 0 && !placedOrder;
    templateBuilder.render('cart', {
        items,
        hasItems,
        loading: cartBusy && !cart && !placedOrder && !cartError,
        empty: Boolean(cart) && !items.length && !placedOrder,
        retry: !cart && !cartBusy && !placedOrder,
        order: placedOrder,
        error: cartError,
        total: cart ? currency.format(cart.total) : ''
    }, elements.cartContent);
    if (focus) {
        const target = elements.cartContent.querySelector(focus);
        const fallback = elements.cartContent.querySelector('[data-action="close"], [data-action="retry-cart"]');
        (target && !target.disabled ? target : fallback ?? document.querySelector('#cart-title')).focus();
    }
}

async function cartOperation(operation, errorText, onSuccess, focus) {
    if (cartBusy || !userService.isLoggedIn()) return;
    const session = userService.session.signal;
    cartBusy = true;
    cartError = '';
    elements.cartContent.setAttribute('aria-busy', 'true');
    try {
        const response = await operation();
        if (!session.aborted) onSuccess(response);
    } catch {
        if (!session.aborted) {
            cartError = errorText;
            notify(errorText, 'error');
        }
    } finally {
        if (!session.aborted) {
            cartBusy = false;
            elements.cartContent.setAttribute('aria-busy', 'false');
            updateCartCount();
            renderCart(focus);
        }
    }
}

function refreshCart() {
    return cartOperation(
        () => cartService.loadCart(),
        'We couldn’t load your cart. Please try again.',
        data => { cart = data; }
    );
}

function viewCart() {
    if (!userService.isLoggedIn()) {
        showLogin('Sign in to view your shopping cart.', viewCart);
        return;
    }
    placedOrder = null;
    openDialog(elements.cartDialog);
    refreshCart();
    renderCart();
    document.querySelector('#cart-title').focus();
}

function addToCart(id, button) {
    if (!userService.isLoggedIn()) {
        showLogin('Sign in to add this item to your cart.', () => addToCart(id));
        return;
    }
    if (cartBusy) return;

    placedOrder = null;
    button?.setAttribute('aria-busy', 'true');
    cartOperation(
        () => cartService.addToCart(id),
        'We couldn’t add this item to your cart.',
        data => {
            cart = data;
            const message = `Added ${data.items[id].product.name} to your cart.`;
            const feedback = button?.closest('#store-modal')?.querySelector('.detail-feedback');
            if (feedback) {
                feedback.textContent = message;
                feedback.hidden = false;
                animateFrom(feedback, { from: { opacity: 0 }, to: { opacity: 1, duration: 0.22 } });
            } else {
                notify(message);
            }
            animateFrom(elements.cartCount, {
                from: { scale: 1.36 },
                to: { scale: 1, duration: 0.38, ease: 'power2.out' }
            });
            if (button?.matches('.product-add')) {
                animateFrom(button, { from: { scale: 0.82 }, to: { scale: 1, duration: 0.28, ease: 'power2.out' } });
            }
        }
    ).finally(() => button?.removeAttribute('aria-busy'));
}

function updateQuantity(id, delta) {
    const quantity = cart?.items[id]?.quantity + delta;
    if (!Number.isInteger(quantity) || quantity < 1) return;

    const nextDelta = quantity === 1 ? 1 : delta;
    cartOperation(
        () => cartService.updateQuantity(id, quantity),
        'We couldn’t update the quantity. Please try again.',
        data => { cart = data; },
        `[data-action="quantity"][data-product="${id}"][data-delta="${nextDelta}"]`
    );
}

function clearCart() {
    cartOperation(
        () => cartService.clearCart(),
        'We couldn’t clear your cart. Please try again.',
        data => {
            cart = data;
            notify('Cart cleared.');
        },
        '[data-action="clear-cart"]'
    );
}

async function checkout() {
    if (cartBusy || !cart || !Object.keys(cart.items).length) return;
    const session = userService.session.signal;

    await cartOperation(
        async () => {
            try {
                return await cartService.checkout();
            } catch (error) {
                // Reload before offering another checkout if the outcome is uncertain.
                if (!session.aborted) cart = null;
                throw error;
            }
        },
        'We couldn’t confirm the order. Reload your cart before trying again.',
        order => {
            placedOrder = order;
            cart = null;
        },
        '[data-action="checkout"]'
    );

    if (!session.aborted && placedOrder) {
        return refreshCart();
    }
}

function showProduct(id) {
    const product = products.find(item => item.productId === id);
    if (!product) return;
    ++modalRevision;
    showModal('image-detail', productView(product));
}

const actions = {
    'sign-in': () => showLogin(),
    'create-account': showRegistration,
    'back-to-sign-in': () => {
        if (!authRequest) showLogin(undefined, nextAfterLogin);
    },
    logout: () => clearSession('Signed out.'),
    profile: showProfile,
    'view-cart': viewCart,
    'product-detail': button => showProduct(Number(button.dataset.product)),
    add: button => addToCart(Number(button.dataset.product), button),
    quantity: button => updateQuantity(Number(button.dataset.product), Number(button.dataset.delta)),
    'clear-cart': clearCart,
    'retry-cart': refreshCart,
    checkout,
    close: button => closeDialog(button.closest('dialog')),
    'retry-catalog': loadProducts,
    'retry-categories': loadCategories,
    'reset-filters': resetFilters
};

function bindEvents() {
    document.addEventListener('click', event => {
        const button = event.target.closest('[data-action], [data-category]');
        if (!button) return;
        if ('category' in button.dataset) {
            if (button.dataset.category !== category) selectCategory(button.dataset.category);
            return;
        }
        actions[button.dataset.action](button);
    });

    document.addEventListener('submit', event => {
        const form = event.target;
        event.preventDefault();
        if (form.id === 'filter-form') applyFilters();
        if (form.id === 'login-form') submitLogin(form);
        if (form.id === 'register-form') submitRegistration(form);
        if (form.id === 'profile-form') saveProfile(form);
    });

    elements.filterForm.addEventListener('input', () => elements.filterForm.elements.maxPrice.setCustomValidity(''));
    elements.sort.addEventListener('change', () => {
        if (products.length && elements.results.getAttribute('aria-busy') === 'false') renderProducts();
    });

    for (const dialog of [elements.modal, elements.cartDialog]) {
        dialog.addEventListener('cancel', event => {
            event.preventDefault();
            closeDialog(dialog);
        });
        dialog.addEventListener('click', event => {
            if (event.target !== dialog) return;
            const bounds = dialog.getBoundingClientRect();
            if (event.clientX < bounds.left || event.clientX > bounds.right ||
                event.clientY < bounds.top || event.clientY > bounds.bottom) closeDialog(dialog);
        });
    }

    elements.modal.addEventListener('close', () => {
        if (elements.modal.open) return;
        ++modalRevision;
        authRequest?.abort();
        authRequest = null;
        nextAfterLogin = undefined;
        elements.modalContent.replaceChildren();
    });

    document.addEventListener('session-expired', () => clearSession('Your session expired. Please sign in again.'));
    window.addEventListener('storage', event => {
        if ((event.key === 'user' || event.key === null) && userService.isLoggedIn()) {
            clearSession('Your session changed. Please sign in again.', false);
        }
    });
}

async function startStore() {
    animateHero();
    bindHeroMotion();
    const desktop = window.matchMedia('(min-width: 850px)');
    elements.filters.open = desktop.matches;
    desktop.addEventListener('change', event => { elements.filters.open = event.matches; });
    updateAccount();

    try {
        await templateBuilder.load(['product', 'login-form', 'register-form', 'profile', 'image-detail', 'cart']);
    } catch {
        elements.count.textContent = 'Store unavailable';
        elements.results.setAttribute('aria-busy', 'false');
        catalogState('The store files couldn’t load. Refresh the page to try again.');
        return;
    }

    bindEvents();
    photosReady = productService.loadPhotos().catch(() => {});
    loadProducts().then(loadCategories);
    if (userService.isLoggedIn()) photosReady.then(refreshCart);
}

startStore();
