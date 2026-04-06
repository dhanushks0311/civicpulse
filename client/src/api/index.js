// client/src/api/index.js
// All backend calls in one file — easy to find and change

import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,         // send cookies automatically
});

// ── Auth ───────────────────────────────────────────────────────────────────
export const register   = (data)         => api.post('/auth/register', data);
export const login      = (data)         => api.post('/auth/login', data);
export const logout     = ()             => api.post('/auth/logout');
export const getMe      = ()             => api.get('/auth/me');
export const forgotPass = (email)        => api.post('/auth/forgot', { email });
export const resetPass  = (data)         => api.post('/auth/reset', data);

// ── Complaints ─────────────────────────────────────────────────────────────
export const submitComplaint    = (form)          => api.post('/complaints', form);       // FormData
export const getMyComplaints    = (params)        => api.get('/complaints/mine', { params });
export const getComplaint       = (id)            => api.get(`/complaints/${id}`);
export const getAllComplaints    = (params)        => api.get('/complaints', { params });  // admin
export const updateComplaintStatus = (id, data)   => api.patch(`/complaints/${id}`, data); // admin
export const getStats           = ()              => api.get('/complaints/stats');         // admin

// ── Violations ─────────────────────────────────────────────────────────────
export const submitViolation   = (form)           => api.post('/violations', form);        // FormData
export const getMyViolations   = ()               => api.get('/violations/mine');
export const getLeaderboard    = ()               => api.get('/violations/leaderboard');
export const getAllViolations   = (params)         => api.get('/violations', { params });   // admin
export const reviewViolation   = (id, data)       => api.patch(`/violations/${id}/review`, data);
export const cancelPoints      = (id)             => api.patch(`/violations/${id}/cancel-points`);
export const addPoints         = (id, points)     => api.patch(`/violations/${id}/add-points`, { points });

// ── Users ──────────────────────────────────────────────────────────────────
export const getAllUsers        = ()              => api.get('/users');                     // admin
