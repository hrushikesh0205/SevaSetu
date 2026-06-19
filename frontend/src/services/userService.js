import api from './api';

export const getProfile = async () => {
  const { data } = await api.get('/users/profile');
  return data?.data ?? data;
};

export const updateProfile = async (payload) => {
  const { data } = await api.put('/users/profile', payload);
  return data?.data ?? data;
};

export const updateNGOProfile = async (payload) => {
  const { data } = await api.put('/users/profile/ngo', payload);
  return data?.data ?? data;
};

export const uploadProfilePhoto = async (file) => {
  const formData = new FormData();
  formData.append('profileImage', file);
  const { data } = await api.post('/users/profile/photo', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data?.data ?? data;
};
