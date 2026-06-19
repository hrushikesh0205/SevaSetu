// In production with separate deployments, set VITE_API_URL to backend URL
// (e.g. https://your-backend.vercel.app or https://your-backend.vercel.app/api)
const isDev = import.meta.env.DEV;

const normalizeApiBaseUrl = (value) => {
  if (!value) return '';
  const trimmed = value.trim().replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

// Priority:
// 1. Use VITE_API_URL if defined (production Vercel)
// 2. Use /api in development (handled by Vite proxy)
// 3. Use /api in production if frontend and backend are deployed together

export const API_BASE_URL =
  normalizeApiBaseUrl(import.meta.env.VITE_API_URL) ||
  (isDev ? '/api' : '/api');

// Roles
export const ROLES = {
  VOLUNTEER: 'volunteer',
  COORDINATOR: 'coordinator',
  NGO: 'ngo',
  ADMIN: 'admin',
};

// Dashboard routing
export const getDashboardPath = (role) => {
  const map = {
    volunteer: '/dashboard/volunteer',
    coordinator: '/dashboard/coordinator',
    ngo: '/dashboard/ngo',
    admin: '/dashboard/admin',
  };
  return map[role] || '/dashboard/volunteer';
};

/**
 * Formats an event date range. Shows a range when start and end fall on different days.
 * @param {string|Date} startDate - Event start datetime
 * @param {string|Date} [endDate] - Event end datetime (optional)
 * @param {'short'|'long'} [length='short'] - 'short' = abbreviated month, 'long' = full month name
 */
export function formatEventDateRange(startDate, endDate, length = 'short') {
  if (!startDate) return 'TBD';
  const start = new Date(startDate);
  if (Number.isNaN(start.getTime())) return 'TBD';
  const end = endDate ? new Date(endDate) : null;
  const hasValidEnd = end && !Number.isNaN(end.getTime());
  const month = length === 'long' ? 'long' : 'short';
  const fullOpts = { month, day: 'numeric', year: 'numeric' };
  const noYearOpts = { month, day: 'numeric' };
  if (!hasValidEnd || start.toDateString() === end.toDateString()) {
    return start.toLocaleDateString('en-US', fullOpts);
  }
  if (start.getFullYear() === end.getFullYear()) {
    return `${start.toLocaleDateString('en-US', noYearOpts)} - ${end.toLocaleDateString('en-US', fullOpts)}`;
  }
  return `${start.toLocaleDateString('en-US', fullOpts)} - ${end.toLocaleDateString('en-US', fullOpts)}`;
}

function parseEventDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function getEventCompletionDate(eventOrDates) {
  if (!eventOrDates) return null;
  const endDate = parseEventDate(eventOrDates.endDate);
  if (endDate) return endDate;
  return parseEventDate(eventOrDates.date);
}

export function isEventCompleted(eventOrDates, now = new Date()) {
  const completionDate = getEventCompletionDate(eventOrDates);
  return completionDate ? completionDate < now : false;
}

export function isEventUpcoming(eventOrDates, now = new Date()) {
  const completionDate = getEventCompletionDate(eventOrDates);
  return completionDate ? completionDate >= now : false;
}
