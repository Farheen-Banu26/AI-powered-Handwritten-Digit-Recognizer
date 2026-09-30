import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

export const checkHealth = async () => {
  const response = await apiClient.get('/health');
  return response.data;
};

export const predictImage = async (base64Image, inputType = 'DRAWING') => {
  const response = await apiClient.post('/predict', {
    image: base64Image,
    input_type: inputType,
  });
  return response.data;
};

export const predictUpload = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post('/predict/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const predictWebcam = async (base64Frame) => {
  const response = await apiClient.post('/predict/webcam', {
    image: base64Frame,
    input_type: 'WEBCAM',
  });
  return response.data;
};

export const getHistory = async (limit = 50, offset = 0) => {
  const response = await apiClient.get(`/history?limit=${limit}&offset=${offset}`);
  return response.data;
};

export const deleteHistoryRecord = async (recordId) => {
  const response = await apiClient.delete(`/history/${recordId}`);
  return response.data;
};

export const clearAllHistory = async () => {
  const response = await apiClient.delete('/history');
  return response.data;
};

export const getModelMetrics = async () => {
  const response = await apiClient.get('/model/metrics');
  return response.data;
};

export default apiClient;
