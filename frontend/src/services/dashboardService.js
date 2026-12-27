import api from './api';

export const dashboardService = {
  async getStatistics() {
    const { data } = await api.get('/dashboard/statistics');
    return data;
  },
  async getAnalytics() {
    const { data } = await api.get('/dashboard/analytics');
    return data;
  },
  async getRecentActivities() {
    const { data } = await api.get('/dashboard/recent-activities');
    return data;
  },
};

export const contactService = {
  async submit(payload) {
    const { data } = await api.post('/contact', payload);
    return data;
  },
  async list() {
    const { data } = await api.get('/contact');
    return data;
  },
  async markRead(id, isRead = true) {
    const { data } = await api.patch(`/contact/${id}/read`, null, { params: { is_read: isRead } });
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/contact/${id}`);
    return data;
  },
};

export const userService = {
  async list() {
    const { data } = await api.get('/users');
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/users', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await api.put(`/users/${id}`, payload);
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/users/${id}`);
    return data;
  },
};
