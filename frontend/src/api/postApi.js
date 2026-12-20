import api from './axios';

/**
 * Fetch public or personal feed posts with optional sort, search, and pagination.
 */
export async function fetchPostsRequest({
  sort = 'latest',
  search = '',
  cursor = null,
  page = 1,
  limit = 10,
  author = null,
  postType = null,
} = {}) {
  const params = { sort, limit };

  if (search && search.trim()) {
    params.search = search.trim();
  }
  if (author) {
    params.author = author;
  }
  if (postType) {
    params.postType = postType;
  }
  if (sort === 'latest' && cursor) {
    params.cursor = cursor;
  } else if (sort !== 'latest' && page > 1) {
    params.page = page;
  }

  const { data } = await api.get('/posts', { params });
  return data;
}

/**
 * Create a new post (text/image/both), poll, or promotion via multipart/form-data.
 */
export async function createPostRequest({
  postType = 'post',
  text = '',
  imageFile = null,
  poll = null,
  promotion = null,
}) {
  const formData = new FormData();
  formData.append('postType', postType);

  if (text && text.trim()) {
    formData.append('text', text.trim());
  }
  if (imageFile) {
    formData.append('image', imageFile);
  }
  if (poll) {
    formData.append('poll', JSON.stringify(poll));
  }
  if (promotion) {
    formData.append('promotion', JSON.stringify(promotion));
  }

  const { data } = await api.post('/posts', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function votePollRequest(postId, optionId) {
  const { data } = await api.post(`/posts/${postId}/vote`, { optionId });
  return data;
}

export async function sharePostRequest(postId) {
  const { data } = await api.post(`/posts/${postId}/share`);
  return data;
}

export async function reportPostRequest(postId, reason) {
  const { data } = await api.post(`/posts/${postId}/report`, { reason });
  return data;
}

export async function updatePostRequest(postId, payload) {
  const { data } = await api.patch(`/posts/${postId}`, payload);
  return data;
}

export async function deletePostRequest(postId) {
  const { data } = await api.delete(`/posts/${postId}`);
  return data;
}

export async function likePostRequest(postId) {
  const { data } = await api.post(`/posts/${postId}/like`);
  return data;
}

export async function unlikePostRequest(postId) {
  const { data } = await api.delete(`/posts/${postId}/like`);
  return data;
}

export async function addCommentRequest(postId, text) {
  const { data } = await api.post(`/posts/${postId}/comments`, { text });
  return data;
}

export async function deleteCommentRequest(postId, commentId) {
  const { data } = await api.delete(`/posts/${postId}/comments/${commentId}`);
  return data;
}
