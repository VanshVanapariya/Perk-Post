import api from './axios';

export async function signupRequest({ username, email, password }) {
  const { data } = await api.post('/auth/signup', { username, email, password });
  return data;
}

export async function loginRequest({ email, password }) {
  const { data } = await api.post('/auth/login', { email, password });
  return data;
}

export async function fetchMeRequest() {
  const { data } = await api.get('/auth/me');
  return data;
}

export async function uploadAvatarRequest(imageFile) {
  const formData = new FormData();
  formData.append('image', imageFile);
  const { data } = await api.patch('/auth/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function removeAvatarRequest() {
  const { data } = await api.delete('/auth/avatar');
  return data;
}

export async function convertPointsRequest(points) {
  const { data } = await api.post('/auth/convert-points', { points });
  return data;
}

export async function convertSlabRequest(slabPoints) {
  const { data } = await api.post('/auth/convert-points', { slabPoints });
  return data;
}

export async function convertInrRequest(amount) {
  const { data } = await api.post('/auth/convert-inr', { amount });
  return data;
}

export async function fetchPointsHistoryRequest(filter = 'all') {
  const { data } = await api.get('/auth/points', { params: { filter } });
  return data;
}

export async function fetchFullProfileRequest() {
  const { data } = await api.get('/auth/profile');
  return data;
}

export async function fetchDailyRewardsRequest() {
  const { data } = await api.get('/auth/daily-rewards');
  return data;
}

export async function followUserRequest(userId) {
  const { data } = await api.post(`/auth/users/${userId}/follow`);
  return data;
}

export async function unfollowUserRequest(userId) {
  const { data } = await api.delete(`/auth/users/${userId}/follow`);
  return data;
}

export async function fetchLeaderboardRequest() {
  const { data } = await api.get('/auth/leaderboard');
  return data;
}
