import api from './api';
import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const getPresignedUrl = async (fileName: string, contentType: string) => {
  const response = await api.get('/upload/presign', {
    params: { filename: fileName, content_type: contentType }
  });
  const { uploadUrl, fileUrl } = response.data;
  return { url: uploadUrl, publicUrl: fileUrl };
};

export const uploadToCos = async (url: string, fileUri: string, contentType: string) => {
  const headers: Record<string, string> = { 'Content-Type': contentType };

  // Add auth token for local upload endpoint only
  if (url.includes('/api/v1/upload/local')) {
    const token = await AsyncStorage.getItem('token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const result = await FileSystem.uploadAsync(url, fileUri, {
    httpMethod: 'PUT',
    uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
    headers,
  });

  if (result.status < 200 || result.status >= 300) {
    throw new Error(`Upload failed with status ${result.status}: ${result.body}`);
  }
};
