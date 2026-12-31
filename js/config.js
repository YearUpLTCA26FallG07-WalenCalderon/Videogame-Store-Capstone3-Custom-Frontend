const config = {
    baseUrl: 'http://localhost:8080'
};

const api = axios.create({
    baseURL: config.baseUrl,
    timeout: 15000
});
