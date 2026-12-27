import api from './api';

export const employeeService = {
  async list(params = {}) {
    const { data } = await api.get('/employees', { params });
    return data;
  },
  async getById(id) {
    const { data } = await api.get(`/employees/${id}`);
    return data;
  },
  async getMe() {
    const { data } = await api.get('/employees/me');
    return data;
  },
  async updateMe(payload) {
    const { data } = await api.put('/employees/me', payload);
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/employees', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await api.put(`/employees/${id}`, payload);
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/employees/${id}`);
    return data;
  },
  async uploadAvatar(id, file) {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await api.post(`/employees/${id}/avatar`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async exportCsv(params = {}) {
    const response = await api.get('/employees/export', {
      params,
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'peopleflow_employees.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
