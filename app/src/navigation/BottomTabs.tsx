import React from 'react';
import { createBottomTabNavigator, type BottomTabBarButtonProps } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import MainScreen from '../screens/tool/MainScreen';
import ConversationListScreen from '../screens/message/ConversationListScreen';
import FeedScreen from '../screens/feed/FeedScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';

const Tab = createBottomTabNavigator();

const CustomPublishButton = ({ accessibilityState, onPress }: BottomTabBarButtonProps) => (
  <TouchableOpacity
    accessibilityRole="button"
    accessibilityState={accessibilityState}
    style={styles.publishButtonWrapper}
    onPress={onPress}
    activeOpacity={0.8}
  >
    <View style={styles.publishButton}>
      <Ionicons name="add" size={38} color="#fff" />
    </View>
  </TouchableOpacity>
);

const BottomTabs = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'Tools') {
            iconName = focused ? 'paw' : 'paw-outline';
          } else if (route.name === 'Messages') {
            iconName = focused ? 'chatbubble' : 'chatbubble-outline';
          } else if (route.name === 'Video') {
            iconName = focused ? 'play-circle' : 'play-circle-outline';
          } else if (route.name === 'Me') {
            iconName = focused ? 'person' : 'person-outline';
          } else if (route.name === 'Publish') {
            iconName = 'add';
            size = 32;
            color = 'white';
          }

          return <Ionicons name={iconName as any} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#FF8C00',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
      })}
    >
      <Tab.Screen name="Tools" component={MainScreen} options={{ tabBarLabel: '工具' }} />
      <Tab.Screen name="Messages" component={ConversationListScreen} options={{ tabBarLabel: '信息' }} />
      <Tab.Screen
        name="Publish"
        component={View} // Dummy component
        options={{
          tabBarLabel: '',
          tabBarShowLabel: false,
          tabBarButton: (props) => (
            <CustomPublishButton {...props} />
          ),
        }}
        listeners={({ navigation }) => ({
          tabPress: (e) => {
            e.preventDefault();
            navigation.navigate('PublishModal');
          },
        })}
      />
      <Tab.Screen name="Video" component={FeedScreen} options={{ tabBarLabel: '视频' }} />
      <Tab.Screen name="Me" component={ProfileScreen} options={{ tabBarLabel: '我' }} />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  publishButtonWrapper: {
    top: -22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  publishButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FF8C00',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
});

export default BottomTabs;
