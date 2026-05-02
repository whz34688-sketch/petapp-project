import { io, Socket } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { config } from '../config';

let socket: Socket | null = null;

export const initSocket = async (userId: string) => {
  const token = await AsyncStorage.getItem('token');
  if (!token) return;

  socket = io(config.socketUrl, {
    auth: { token },
  });

  socket.on('connect', () => {
    console.log('Connected to socket server');
  });

  socket.on('disconnect', () => {
    console.log('Disconnected from socket server');
  });

  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
