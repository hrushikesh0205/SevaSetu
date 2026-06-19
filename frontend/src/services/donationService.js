import api from './api';

function toDonationFormData(payload = {}) {
  const formData = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    if (key === 'imageFile') {
      if (value instanceof File) {
        formData.append('image', value);
      }
      return;
    }
    formData.append(key, String(value));
  });
  return formData;
}

export const getDonationFeed = async () => {
  const { data } = await api.get('/donations/feed');
  return data?.data ?? { offers: [], needs: [] };
};

export const createDonationOffer = async (payload) => {
  const { data } = await api.post('/donations/offers', toDonationFormData(payload));
  return data?.data ?? data;
};

export const getVolunteerDonationHub = async () => {
  const { data } = await api.get('/donations/volunteer');
  return data?.data ?? { offers: [], requests: [] };
};

export const approveDonationRequest = async (id) => {
  const { data } = await api.patch(`/donations/requests/${id}/approve`);
  return data?.data ?? data;
};

export const declineDonationRequest = async (id) => {
  const { data } = await api.patch(`/donations/requests/${id}/decline`);
  return data?.data ?? data;
};

export const createDonationNeed = async (payload) => {
  const { data } = await api.post('/donations/needs', toDonationFormData(payload));
  return data?.data ?? data;
};

export const getNGODonationHub = async () => {
  const { data } = await api.get('/donations/ngo');
  return data?.data ?? { needs: [], requests: [] };
};

export const requestDonationOffer = async (offerId, payload) => {
  const { data } = await api.post(`/donations/offers/${offerId}/request`, payload);
  return data?.data ?? data;
};

export const scheduleDonationPickup = async (id, payload) => {
  const { data } = await api.patch(`/donations/requests/${id}/schedule-pickup`, payload);
  return data?.data ?? data;
};