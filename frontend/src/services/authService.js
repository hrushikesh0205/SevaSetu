import api from './api';

export const register = async (payload) => {
  const proofFile = payload?.supportingDocumentFile;
  if (proofFile instanceof File) {
    const formData = new FormData();
    Object.entries(payload || {}).forEach(([key, value]) => {
      if (key === 'supportingDocumentFile') return;
      if (value === undefined || value === null || value === '') return;
      formData.append(key, String(value));
    });
    formData.append('supportingDocument', proofFile);
    const { data } = await api.post('/auth/register', formData);
    return data;
  }

  const { data } = await api.post('/auth/register', payload);
  return data;
};

export const login = async (email, password) => {
  const { data } = await api.post('/auth/login', { email, password });
  return data;
};
