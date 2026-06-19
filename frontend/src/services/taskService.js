import api from './api';

export const getCoordinatorTasks = async (eventId = null) => {
  const path = eventId ? `/coordinator/events/${eventId}/tasks` : '/coordinator/tasks';
  const { data } = await api.get(path);
  return data?.data ?? [];
};

export const assignCoordinatorTask = async (eventId, payload) => {
  const { data } = await api.post(`/coordinator/events/${eventId}/tasks`, payload);
  return data?.data ?? data;
};

export const reviewCoordinatorTask = async (taskId, payload) => {
  const { data } = await api.patch(`/coordinator/tasks/${taskId}/review`, payload);
  return data?.data ?? data;
};

export const getVolunteerTasks = async () => {
  const { data } = await api.get('/volunteer/tasks');
  return data?.data ?? [];
};

export const submitVolunteerTask = async (taskId, { message, proofFile }) => {
  const formData = new FormData();
  if (message) formData.append('message', message);
  if (proofFile) formData.append('proof', proofFile);

  const { data } = await api.post(`/volunteer/tasks/${taskId}/submit`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  return data?.data ?? data;
};
