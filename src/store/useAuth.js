import { create } from 'zustand';
import { api } from '../lib/api.js';
import { flush } from '../lib/sync.js';

export const useAuth = create((set) => ({
  user: null,
  status: 'loading', // 'loading' | 'guest' | 'authed'
  error: '',

  // cek cookie sesi saat aplikasi dibuka
  init: async () => {
    try {
      const { user } = await api('/auth/me');
      set({ user, status: 'authed', error: '' });
    } catch (err) {
      set({ user: null, status: 'guest', error: err.status === 401 ? '' : err.message });
    }
  },

  login: async (username, password) => {
    const { user } = await api('/auth/login', { username, password });
    set({ user, status: 'authed', error: '' });
  },
  register: async (username, password) => {
    const { user } = await api('/auth/register', { username, password });
    set({ user, status: 'authed', error: '' });
  },
  google: async (credential) => {
    const { user } = await api('/auth/google', { credential });
    set({ user, status: 'authed', error: '' });
  },
  logout: async () => {
    await flush(); // simpan perubahan terakhir sebelum sesi ditutup
    await api('/auth/logout', undefined, 'POST');
    window.google?.accounts.id.disableAutoSelect();
    set({ user: null, status: 'guest', error: '' });
  },
}));