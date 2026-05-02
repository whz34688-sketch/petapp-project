import React from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';

const SettingsScreen = () => {
  const navigation = useNavigation<any>();
  const { user, logout } = useAuth();
  const isGuest = user?.authProvider === 'guest';
  const statusText = isGuest ? '游客账号' : '手机号账号';
  const version = Constants.expoConfig?.version || '1.0.0';

  const handleLogout = () => {
    Alert.alert('提示', '确定要退出登录吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '退出登录',
        style: 'destructive',
        onPress: logout,
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.title}>设置</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>账号</Text>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>当前状态</Text>
          <Text style={styles.rowValue}>{statusText}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>手机号</Text>
          <Text style={styles.rowValue}>{user?.phone || '未绑定'}</Text>
        </View>
        {user?.authProvider === 'phone' && (
          <TouchableOpacity style={styles.row} onPress={() => navigation.navigate('SetPassword')}>
            <Text style={styles.rowLabel}>设置密码</Text>
            <View style={styles.rowAction}>
              <Text style={styles.rowValue}>去设置</Text>
              <Ionicons name="chevron-forward" size={18} color="#B8B8B8" />
            </View>
          </TouchableOpacity>
        )}
        {isGuest && (
          <TouchableOpacity
            style={styles.bindButton}
            onPress={() => navigation.navigate('Login', { mode: 'bind' })}
          >
            <Text style={styles.bindButtonText}>绑定手机号</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>信息</Text>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>版本</Text>
          <Text style={styles.rowValue}>{version}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>关于</Text>
          <Text style={styles.rowValue}>宠物品种与社区</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>退出登录</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F8F8',
    paddingTop: 50,
  },
  header: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    backgroundColor: '#fff',
  },
  title: {
    color: '#222',
    fontSize: 18,
    fontWeight: '700',
  },
  section: {
    backgroundColor: '#fff',
    marginTop: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  sectionTitle: {
    color: '#999',
    fontSize: 13,
    marginBottom: 8,
  },
  row: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#EFEFEF',
  },
  rowLabel: {
    color: '#333',
    fontSize: 15,
  },
  rowValue: {
    color: '#777',
    fontSize: 14,
  },
  rowAction: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bindButton: {
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FF8C00',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  bindButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  logoutButton: {
    height: 46,
    borderRadius: 23,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 18,
    marginTop: 'auto',
    marginBottom: 34,
  },
  logoutText: {
    color: '#E53935',
    fontSize: 16,
    fontWeight: '700',
  },
});

export default SettingsScreen;
