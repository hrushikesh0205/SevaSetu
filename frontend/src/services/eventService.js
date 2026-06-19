import api from './api';

export const getEvents = async (params = {}) => {
  try {
    const sanitized = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v != null && v !== '')
    );
    const { data } = await api.get('/events', { params: sanitized });
    const list = data?.events ?? data?.data ?? (Array.isArray(data) ? data : []);
    return list;
  } catch (err) {
    if (err.response?.status === 400) {
      throw new Error(err.response?.data?.message || 'Invalid request. Please try again.');
    }
    throw err;
  }
};

export const getEventById = async (id) => {
  const { data } = await api.get(`/events/${id}`);
  return data?.data ?? data;
};

export const createEvent = async (dataOrFormData) => {
  const { data } = await api.post('/events', dataOrFormData);
  return data;
};

export const updateEvent = async (eventId, payload) => {
  const { data } = await api.put(`/events/${eventId}`, payload);
  return data;
};

export const registerForEvent = async (eventId, body = {}) => {
  const { data } = await api.post(`/events/${eventId}/register`, body);
  return data;
};

export const getPlatformStats = async () => {
  try {
    const { data } = await api.get('/stats');
    return data;
  } catch {
    return null;
  }
};

export const getVolunteerStats = async () => {
  try {
    const { data } = await api.get('/volunteer/stats');
    return data;
  } catch {
    return null;
  }
};

export const getVolunteerEvents = async () => {
  try {
    const { data } = await api.get('/volunteer/events');
    if (data?.registered && data?.completed) {
      return data;
    }
    const list = Array.isArray(data) ? data : (data?.events ?? []);
    return { registered: list, completed: [] };
  } catch {
    return { registered: [], completed: [] };
  }
};

export const getVolunteerCertificates = async () => {
  try {
    const { data } = await api.get('/volunteer/certificates');
    return data?.certificates ?? (Array.isArray(data) ? data : []);
  } catch {
    return [];
  }
};

/**
 * Downloads a certificate PDF for the given certificate (registration) ID.
 * Generates the certificate on-the-fly and triggers a browser download.
 */
export const downloadVolunteerCertificate = async (certificateId, suggestedFilename) => {
  const { data } = await api.get(`/volunteer/certificates/${certificateId}/download`, {
    responseType: 'blob',
  });
  const url = URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = suggestedFilename || `Certificate_${certificateId}.pdf`;
  link.click();
  URL.revokeObjectURL(url);
};

export const getNGOStats = async () => {
  try {
    const { data } = await api.get('/ngo/stats');
    return data;
  } catch {
    return null;
  }
};

export const getNGOEvents = async () => {
  try {
    const { data } = await api.get('/ngo/events');
    return data?.events ?? data?.data ?? (Array.isArray(data) ? data : []);
  } catch {
    return [];
  }
};

export const getCoordinatorEvents = async () => {
  try {
    const { data } = await api.get('/coordinator/events');
    return data?.data ?? data?.events ?? (Array.isArray(data) ? data : []);
  } catch {
    return [];
  }
};

export const getCoordinatorEventVolunteers = async (eventId) => {
  try {
    const { data } = await api.get(`/coordinator/events/${eventId}/volunteers`);
    return data?.data ?? [];
  } catch {
    return [];
  }
};

export const getCoordinatorVolunteerRecommendations = async (eventId) => {
  try {
    const { data } = await api.get(`/coordinator/events/${eventId}/recommendations`);
    return data?.data ?? { recommendations: [] };
  } catch {
    return { recommendations: [] };
  }
};

export const getCoordinatorLiveMapData = async (eventId) => {
  const { data } = await api.get(`/coordinator/events/${eventId}/live-map`);
  return data?.data ?? { event: null, volunteers: [] };
};

export const getVolunteerProfileByCoordinator = async (volunteerId) => {
  const { data } = await api.get(`/coordinator/volunteer/${volunteerId}`);
  return data?.data ?? data;
};

export const markAttendance = async (eventId, volunteerIds) => {
  const { data } = await api.put(`/events/${eventId}/attendance`, { volunteerIds });
  return data;
};

export const getAttendanceCode = async (eventId) => {
  const { data } = await api.get(`/coordinator/events/${eventId}/attendance-code`);
  return data?.data ?? data;
};

export const markSelfAttendance = async (eventId, payload) => {
  const { data } = await api.post(`/events/${eventId}/self-attendance`, payload);
  return data;
};

export const submitGeofenceSample = async (eventId, payload) => {
  const { data } = await api.post(`/events/${eventId}/geofence-sample`, payload);
  return data;
};

export const finalizeVolunteerAttendance = async (eventId, volunteerId, decision) => {
  const { data } = await api.put(`/events/${eventId}/finalize-attendance`, {
    volunteerId,
    decision,
  });
  return data;
};

export const submitVolunteerFeedback = async (eventId, payload) => {
  const { data } = await api.post(`/events/${eventId}/feedback`, payload);
  return data;
};

export const getNGORegistrations = async () => {
  try {
    const { data } = await api.get('/ngo/registrations');
    return data?.registrations ?? data?.data ?? (Array.isArray(data) ? data : []);
  } catch {
    return [];
  }
};

export const getNGOCoordinators = async () => {
  try {
    const { data } = await api.get('/ngo/coordinators');
    return data?.data ?? (Array.isArray(data) ? data : []);
  } catch {
    return [];
  }
};

export const createNGOCoordinator = async (payload) => {
  const { data } = await api.post('/ngo/coordinators', payload);
  return data;
};

export const deleteNGOCoordinator = async (id) => {
  const { data } = await api.delete(`/ngo/coordinators/${id}`);
  return data;
};

export const approveRegistration = async (registrationId) => {
  const { data } = await api.put(`/registrations/${registrationId}/approve`);
  return data;
};

export const rejectRegistration = async (registrationId) => {
  const { data } = await api.put(`/registrations/${registrationId}/reject`);
  return data;
};

export const offerRole = async (registrationId, offeredRole) => {
  const { data } = await api.put(`/registrations/${registrationId}/offer-role`, { offeredRole });
  return data;
};

export const acceptOffer = async (registrationId) => {
  const { data } = await api.put(`/registrations/${registrationId}/accept-offer`);
  return data;
};

export const declineOffer = async (registrationId) => {
  const { data } = await api.put(`/registrations/${registrationId}/decline-offer`);
  return data;
};

export const updateEventCoordinates = async (eventId, lat, lng) => {
  const { data } = await api.patch(`/events/${eventId}/coordinates`, { lat, lng });
  return data;
};

// ─── Coordinator Report APIs ────────────────────────────────────────────────

export const getCoordinatorEventStats = async (eventId) => {
  try {
    const { data } = await api.get(`/coordinator/events/${eventId}/stats`);
    return data?.data ?? data;
  } catch {
    return null;
  }
};

export const submitEventReport = async (eventId, reportData) => {
  const { data } = await api.post(`/coordinator/events/${eventId}/report`, reportData);
  return data;
};

export const getEventReport = async (eventId) => {
  try {
    const { data } = await api.get(`/coordinator/events/${eventId}/report`);
    return data?.data ?? null;
  } catch {
    return null;
  }
};

export const sendReportToAdmin = async (eventId) => {
  const { data } = await api.put(`/coordinator/events/${eventId}/report/send`);
  return data;
};

// ─── NGO/Admin Report APIs ──────────────────────────────────────────────────

export const getAdminReports = async () => {
  try {
    const { data } = await api.get('/ngo/reports');
    return data?.data ?? [];
  } catch {
    return [];
  }
};

export const getAdminReportByEvent = async (eventId) => {
  try {
    const { data } = await api.get(`/ngo/reports/${eventId}`);
    return data?.data ?? null;
  } catch {
    return null;
  }
};

export const getSavedEventImprovementReport = async (eventId) => {
  try {
    const { data } = await api.get(`/ngo/reports/${eventId}/improvement-analysis`);
    return data?.data ?? null;
  } catch {
    return null;
  }
};

export const generateEventImprovementReport = async (eventId) => {
  const { data } = await api.post(`/ngo/reports/${eventId}/improvement-analysis`);
  return data?.data ?? null;
};

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export const downloadNgoEventReportPdf = async (eventId, suggestedFilename) => {
  const { data } = await api.get(`/ngo/reports/events/${eventId}/pdf`, {
    responseType: 'blob',
  });
  triggerBlobDownload(new Blob([data], { type: 'application/pdf' }), suggestedFilename || `event-report-${eventId}.pdf`);
};

export const downloadEventImprovementReportPdf = async (eventId, suggestedFilename = 'event-improvement-report.pdf') => {
  const { data } = await api.get(`/ngo/reports/${eventId}/improvement-analysis/pdf`, {
    responseType: 'blob',
  });
  triggerBlobDownload(new Blob([data], { type: 'application/pdf' }), suggestedFilename);
};

export const downloadNgoEventVolunteersCsv = async (eventId, suggestedFilename) => {
  const { data } = await api.get(`/ngo/reports/events/${eventId}/volunteers.csv`, {
    responseType: 'blob',
  });
  triggerBlobDownload(new Blob([data], { type: 'text/csv;charset=utf-8;' }), suggestedFilename || `volunteers-${eventId}.csv`);
};


