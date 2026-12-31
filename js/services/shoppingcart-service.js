class ShoppingCartService {
    loadCart() {
        return userService.privateRequest('get', '/cart');
    }

    addToCart(productId) {
        return userService.privateRequest('post', `/cart/products/${productId}`);
    }

    updateQuantity(productId, quantity) {
        return userService.privateRequest('put', `/cart/products/${productId}`, { quantity });
    }

    clearCart() {
        return userService.privateRequest('delete', '/cart');
    }

    checkout() {
        return userService.privateRequest('post', '/orders');
    }
}

const cartService = new ShoppingCartService();
