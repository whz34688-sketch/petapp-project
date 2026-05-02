import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { AuthProvider } from './src/context/AuthContext';
import { ToastProvider } from './src/components/Toast';
import ErrorBoundary from './src/components/ErrorBoundary';
import RootStack from './src/navigation/RootStack';
import { navigationRef } from './src/navigation/navigationRef';
import { StatusBar } from 'expo-status-bar';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <NavigationContainer ref={navigationRef}>
            <RootStack />
            <StatusBar style="auto" />
          </NavigationContainer>
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
