import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import BottomTabs from './BottomTabs';
import PublishScreen from '../screens/publish/PublishScreen';
import SearchScreen from '../screens/tool/SearchScreen';
import ResultScreen from '../screens/tool/ResultScreen';
import BreedDetailScreen from '../screens/tool/BreedDetailScreen';
import TypeSelectScreen from '../screens/tool/TypeSelectScreen';
import ChatScreen from '../screens/message/ChatScreen';
import OtherProfileScreen from '../screens/profile/OtherProfileScreen';
import EditProfileScreen from '../screens/profile/EditProfileScreen';
import SettingsScreen from '../screens/profile/SettingsScreen';
import PostDetailScreen from '../screens/post/PostDetailScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import SetPasswordScreen from '../screens/auth/SetPasswordScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';

const Stack = createNativeStackNavigator();

const RootStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={BottomTabs} />
      
      {/* Tool Screens */}
      <Stack.Screen name="TypeSelect" component={TypeSelectScreen} />
      <Stack.Screen name="Search" component={SearchScreen} />
      <Stack.Screen name="Result" component={ResultScreen} />
      <Stack.Screen name="BreedDetail" component={BreedDetailScreen} />
      
      {/* Message Screens */}
      <Stack.Screen name="Chat" component={ChatScreen} />
      
      {/* Profile Screens */}
      <Stack.Screen name="OtherProfile" component={OtherProfileScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      
      {/* Post Screens */}
      <Stack.Screen name="PostDetail" component={PostDetailScreen} />

      {/* Auth Screens */}
      <Stack.Screen name="SetPassword" component={SetPasswordScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />

      {/* Modal Screens */}
      <Stack.Group screenOptions={{ presentation: 'modal' }}>
        <Stack.Screen name="PublishModal" component={PublishScreen} />
        <Stack.Screen name="Login" component={LoginScreen} options={{ presentation: 'modal' }} />
        <Stack.Screen name="Register" component={RegisterScreen} options={{ presentation: 'modal' }} />
      </Stack.Group>
    </Stack.Navigator>
  );
};

export default RootStack;
