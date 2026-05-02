import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Image, Alert } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import * as ImagePicker from 'expo-image-picker';
import { getPresignedUrl, uploadToCos } from '../../services/upload';
import { updateMyProfile } from '../../services/users';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

const EditProfileScreen = () => {
  const { user, updateUser } = useAuth();
  const navigation = useNavigation();
  const [nickname, setNickname] = useState(user?.nickname || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [localAvatarUri, setLocalAvatarUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [avatarError, setAvatarError] = useState(false);

  const pickAvatar = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      const uri = result.assets[0].uri;
      setLocalAvatarUri(uri);
      setAvatarError(false);
      setSaving(true);
      try {
        const fileName = `avatar-${user?.id}-${Date.now()}.jpg`;
        const { url, publicUrl } = await getPresignedUrl(fileName, 'image/jpeg');
        await uploadToCos(url, uri, 'image/jpeg');
        setAvatarUrl(publicUrl);
      } catch (error) {
        Alert.alert('错误', '头像上传失败');
      } finally {
        setSaving(false);
      }
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updatedProfile = await updateMyProfile({ nickname, bio, avatarUrl });
      updateUser(updatedProfile);
      Alert.alert('成功', '资料已更新', [{ text: '确定', onPress: () => navigation.goBack() }]);
    } catch (error) {
      Alert.alert('错误', '保存失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={28} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>编辑资料</Text>
        <TouchableOpacity onPress={handleSave} disabled={saving}>
          <Text style={[styles.saveBtnText, saving && { color: '#999' }]}>保存</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.avatarContainer}>
        <TouchableOpacity onPress={pickAvatar}>
          {(localAvatarUri || avatarUrl) && !avatarError ? (
            <Image
              source={{ uri: localAvatarUri || avatarUrl }}
              style={styles.avatar}
              onError={() => setAvatarError(true)}
            />
          ) : (
            <View style={[styles.avatar, styles.placeholder]}>
              <Ionicons name="person" size={50} color="#DDD" />
            </View>
          )}
          <View style={styles.avatarOverlay}>
            <Ionicons name="camera" size={24} color="white" />
          </View>
        </TouchableOpacity>
        <Text style={styles.changeAvatarText}>点击更换头像</Text>
      </View>

      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>昵称</Text>
          <TextInput
            style={styles.input}
            value={nickname}
            onChangeText={setNickname}
            placeholder="设置您的昵称"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>简介</Text>
          <TextInput
            style={[styles.input, styles.bioInput]}
            value={bio}
            onChangeText={setBio}
            placeholder="介绍一下自己吧"
            multiline
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 50,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  saveBtnText: {
    fontSize: 16,
    color: '#FF8C00',
    fontWeight: 'bold',
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  placeholder: {
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarOverlay: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  changeAvatarText: {
    marginTop: 10,
    color: '#999',
    fontSize: 12,
  },
  form: {
    paddingHorizontal: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  input: {
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
    paddingVertical: 8,
    fontSize: 16,
  },
  bioInput: {
    textAlignVertical: 'top',
    minHeight: 40,
    paddingBottom: 8,
  },
});

export default EditProfileScreen;
