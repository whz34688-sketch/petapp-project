import api from './api';

export interface Breed {
  id: string;
  type: 'cat' | 'dog';
  nameZh: string;
  nameEn: string;
  aliases: string[];
  coverUrl: string | null;
  galleryUrls: string[];
  recommendReason?: string;
  traits: string[];
  priceMin: number;
  priceMax: number;
  priceCurrency: string;
  priceNote: string;
  size: string;
  colors: string[];
  filterColors: string[];
  exerciseLevel: string;
  affectionLevel: string;
  goodForBeginner: boolean;
  intro: string;
  careHair: string;
  careShedding: string;
  careGrooming: string;
  careExercise: string;
  careCharacter: string;
  careHealth: string;
  suitableFor: string[];
  popularityLevel: string;
  content?: string; // Keep for backward compatibility if used
}

export const getBreeds = async (type?: 'cat' | 'dog') => {
  const response = await api.get('/breeds', { params: { type } });
  return response.data.list;
};

export const searchBreeds = async (q: string, type?: 'cat' | 'dog') => {
  const response = await api.get('/breeds/search', { params: { q, type } });
  return response.data.list;
};

export const getBreedDetail = async (id: string) => {
  const response = await api.get(`/breeds/${id}`);
  return response.data.breed;
};

export const filterBreeds = async (filterParams: any) => {
  const response = await api.post('/breeds/filter', filterParams);
  return response.data.list;
};

export const getBreedPosts = async (id: string, page = 1, limit = 20) => {
  const response = await api.get(`/breeds/${id}/posts`, { params: { page, limit } });
  return response.data.list;
};
