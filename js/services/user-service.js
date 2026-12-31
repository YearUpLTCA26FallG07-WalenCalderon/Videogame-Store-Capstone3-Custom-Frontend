class UserService {
    currentUser = null;
    session = new AbortController();

    constructor() {
        try {
            const saved = JSON.parse(localStorage.getItem('user'));
            if (saved && typeof saved.token === 'string' && saved.token && typeof saved.username === 'string') {
                this.currentUser = { token: saved.token, username: saved.username };
            } else {
                localStorage.removeItem('user');
            }
        } catch {
            this.removeStoredUser();
        }
    }

    isLoggedIn() {
        return this.currentUser !== null;
    }

    register(username, password, confirmPassword, signal) {
        return api.post('/register', { username, password, confirmPassword, role: 'USER' }, { signal });
    }

    async login(username, password, signal) {
        const { data } = await api.post('/login', { username, password }, { signal });
        if (signal.aborted) return;

        this.currentUser = { token: data.token, username: data.user.username };
        try {
            localStorage.setItem('user', JSON.stringify(this.currentUser));
        } catch {
            // The current tab can still use the session when storage is unavailable.
        }
    }

    logout(removeStoredUser = true) {
        this.session.abort();
        this.session = new AbortController();
        this.currentUser = null;
        if (removeStoredUser) this.removeStoredUser();
        delete axios.defaults.headers.common.Authorization;
        delete api.defaults.headers.common.Authorization;
    }

    removeStoredUser() {
        try {
            localStorage.removeItem('user');
        } catch {
            // A browser policy can disable access to localStorage.
        }
    }

    async privateRequest(method, url, data) {
        const { token } = this.currentUser;
        const { signal } = this.session;
        try {
            const response = await api.request({
                method, url, data, signal,
                headers: { Authorization: `Bearer ${token}` }
            });
            return response.data;
        } catch (error) {
            if (!signal.aborted && error.response?.status === 401) {
                document.dispatchEvent(new Event('session-expired'));
            }
            throw error;
        }
    }
}

const userService = new UserService();
