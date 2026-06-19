import api from './api';

export const getAdminOverview = async () => {
  const { data } = await api.get('/admin/overview');
  return data?.data ?? data;
};

export const getAdminUsers = async () => {
  const { data } = await api.get('/admin/users');
  return data?.data ?? data;
};

export const getNGOApplications = async (status = 'pending') => {
  const { data } = await api.get('/admin/applications', { params: { status } });
  return data?.data ?? [];
};

export const approveNGOApplication = async (id, note = '') => {
  const { data } = await api.patch(`/admin/applications/${id}/approve`, { note });
  return data?.data ?? data;
};

export const rejectNGOApplication = async (id, note = '') => {
  const { data } = await api.patch(`/admin/applications/${id}/reject`, { note });
  return data?.data ?? data;
};

export const getAdminEvents = async () => {
  const { data } = await api.get('/admin/events');
  return data?.data ?? [];
};

export const getAdminDonations = async () => {
  const { data } = await api.get('/admin/donations');
  return data?.data ?? data;
};