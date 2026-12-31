class ProductService {
    photos = new Set();

    async loadPhotos() {
        const { data } = await axios.get('images/products/photos.json');
        this.photos = new Set(data);
    }

    imageFor(photo) {
        return this.photos.has(photo) ? `images/products/${photo}` : 'images/save-point.png';
    }

    async search(params, signal) {
        const { data } = await api.get('/products', { params, signal });
        return data;
    }
}

const productService = new ProductService();
