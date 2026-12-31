class ProductService {
    photos = new Map();

    async loadPhotos() {
        const { data } = await axios.get('images/products/photos.json');
        this.photos = new Map(Object.entries(data));
    }

    imageFor(photo) {
        return this.photos.has(photo) ? `images/products/${photo}` : 'images/save-point.png';
    }

    coverFrameFor(photo) {
        const bounds = this.photos.get(photo);
        if (!bounds) return '';

        const [sourceWidth, sourceHeight, left, top, right, bottom] = bounds;
        const width = right - left;
        const height = bottom - top;

        // Position the full image behind a frame sized to the artwork inside it.
        return [
            `--cover-ratio: ${width / height}`,
            `--cover-width: ${sourceWidth / width * 100}%`,
            `--cover-height: ${sourceHeight / height * 100}%`,
            `--cover-left: ${-left / width * 100}%`,
            `--cover-top: ${-top / height * 100}%`
        ].join('; ');
    }

    async search(params, signal) {
        const { data } = await api.get('/products', { params, signal });
        return data;
    }
}

const productService = new ProductService();
