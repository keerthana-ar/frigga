import axios from 'axios';

// Base URL comes from client/.env (VITE_API_URL), with a local default
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Shared axios instance for all backend requests
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Helper to pull a readable message from backend errors ({ error: "..." })
export function getErrorMessage(err) {
  return (
    err?.response?.data?.error ||
    err?.response?.data?.message ||
    err?.message ||
    'Something went wrong. Please try again.'
  );
}

// --- Resources API ---

export async function getResources() {
  const res = await api.get('/api/resources');
  return res.data;
}

export async function getResource(id) {
  const res = await api.get(`/api/resources/${id}`);
  return res.data;
}

export async function createResource(data) {
  const res = await api.post('/api/resources', data);
  return res.data;
}

export async function updateResource(id, data) {
  const res = await api.put(`/api/resources/${id}`, data);
  return res.data;
}

export async function deleteResource(id) {
  const res = await api.delete(`/api/resources/${id}`);
  return res.data;
}

// --- Bookings API ---

export async function getBookings(filters = {}) {
  const params = {};
  if (filters.resource) params.resource = filters.resource;
  if (filters.date) params.date = filters.date;

  const res = await api.get('/api/bookings', { params });
  return res.data;
}

export async function getBooking(id) {
  const res = await api.get(`/api/bookings/${id}`);
  return res.data;
}

export async function createBooking(data) {
  const res = await api.post('/api/bookings', data);
  return res.data;
}

export async function updateBooking(id, data) {
  const res = await api.put(`/api/bookings/${id}`, data);
  return res.data;
}

export async function cancelBooking(id) {
  const res = await api.put(`/api/bookings/${id}/cancel`);
  return res.data;
}

export default api;
