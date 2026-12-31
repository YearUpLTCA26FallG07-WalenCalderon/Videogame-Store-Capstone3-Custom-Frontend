class CategoryService {
    async getAllCategories() {
        const { data } = await api.get('/categories');
        return data;
    }
}

const categoryService = new CategoryService();
