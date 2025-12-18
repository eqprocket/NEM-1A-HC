// api.js - Simple wrapper for fetch
export const API_BASE = '/api';

export const getAuthHeaders = () => {
    const token = localStorage.getItem('access_token');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
};

export const login = async (username, password) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
};

export const register = async (username, email, password) => {
    const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password })
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
};

export const getGallery = async (page = 1) => {
    const res = await fetch(`${API_BASE}/fotos?page=${page}`, {
        headers: getAuthHeaders()
    });
    if (res.status === 401) window.location.href = '/login';
    return res.json();
};
