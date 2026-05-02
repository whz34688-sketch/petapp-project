import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, TextInput, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation } from '@react-navigation/native';
import BreedPicker from '../../components/BreedPicker';
import { Breed } from '../../services/breeds';
import { getPresignedUrl, uploadToCos } from '../../services/upload';
import { createPost } from '../../services/posts';
import { useLoginGuard } from '../../hooks/useLoginGuard';
import { config } from '../../config';

const PublishScreen = () => {
  const navigation = useNavigation<any>();
  const { requireLogin } = useLoginGuard();
  const [mode, setMode] = useState<'image' | 'video'>('image');
  const [media, setMedia] = useState<string[]>([]);
  const [selectedBreed, setSelectedBreed] = useState<Breed | null>(null);
  const [description, setDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const mediaUploadEnabled = mode === 'image' ? config.enableImageUpload : config.enableVideoUpload;
  const publishDisabled = uploading || media.length === 0;

  const pickMedia = async () => {
    if (!mediaUploadEnabled) {
      Alert.alert('提示', '内测阶段暂未开放');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: mode === 'image' ? ImagePicker.MediaTypeOptions.Images : ImagePicker.MediaTypeOptions.Videos,
      allowsMultipleSelection: mode === 'image',
      selectionLimit: mode === 'image' ? 5 : 1,
      quality: 0.8,
    });

    if (!result.canceled) {
      setMedia(result.assets.map(asset => asset.uri));
    }
  };

  const handleModePress = (nextMode: 'image' | 'video') => {
    setMode(nextMode);
    setMedia([]);
    const enabled = nextMode === 'image' ? config.enableImageUpload : config.enableVideoUpload;
    if (!enabled) {
      Alert.alert('提示', '内测阶段暂未开放');
    }
  };

  const removeMedia = (index: number) => {
    setMedia(prev => prev.filter((_, i) => i !== index));
  };

  const handlePublish = () => {
    requireLogin(async () => {
      if (media.length === 0) return Alert.alert('提示', '请选择图片或视频');
      if (!selectedBreed) return Alert.alert('提示', '请选择品种');

      setUploading(true);
      try {
        const mediaUrls = await Promise.all(media.map(async (uri) => {
          const fileName = uri.split('/').pop() || `upload-${Date.now()}`;
          const contentType = mode === 'image' ? 'image/jpeg' : 'video/mp4';
          const { url, publicUrl } = await getPresignedUrl(fileName, contentType);
          try {
            await uploadToCos(url, uri, contentType);
          } catch (uploadError) {
            throw new Error('UPLOAD_FAILED');
          }
          return publicUrl;
        }));

        await createPost({
          mediaType: mode,
          mediaUrls,
          breedId: selectedBreed.id,
          description
        });

        Alert.alert('成功', '发布成功！', [{ text: '确定', onPress: () => navigation.goBack() }]);
      } catch (error: any) {
        console.error('Publish error:', error);
        if (error.message === 'UPLOAD_FAILED') {
          Alert.alert('错误', '图片上传失败，请重试');
        } else {
          Alert.alert('错误', '发布失败，请稍后重试');
        }
      } finally {
        setUploading(false);
      }
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={28} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>发布内容</Text>
        <TouchableOpacity onPress={handlePublish} disabled={publishDisabled}>
          <Text style={[styles.publishBtnText, publishDisabled && styles.publishBtnTextDisabled]}>
            {uploading ? '上传中...' : '发布'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.modeSwitch}>
          <TouchableOpacity 
            style={[
              styles.modeBtn,
              mode === 'image' && styles.modeBtnActive,
              !config.enableImageUpload && styles.modeBtnDisabled,
            ]}
            onPress={() => handleModePress('image')}
          >
            <Text
              style={[
                styles.modeText,
                mode === 'image' && styles.modeTextActive,
                !config.enableImageUpload && styles.modeTextDisabled,
              ]}
            >
              图片
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[
              styles.modeBtn,
              mode === 'video' && styles.modeBtnActive,
              !config.enableVideoUpload && styles.modeBtnDisabled,
            ]}
            onPress={() => handleModePress('video')}
          >
            <Text
              style={[
                styles.modeText,
                mode === 'video' && styles.modeTextActive,
                !config.enableVideoUpload && styles.modeTextDisabled,
              ]}
            >
              视频
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.mediaContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {media.map((uri, index) => (
              <View key={index} style={styles.mediaWrapper}>
                <Image source={{ uri }} style={styles.previewImage} />
                <TouchableOpacity style={styles.removeBtn} onPress={() => removeMedia(index)}>
                  <Ionicons name="close-circle" size={20} color="red" />
                </TouchableOpacity>
              </View>
            ))}
            {media.length < (mode === 'image' ? 5 : 1) && (
              <TouchableOpacity
                style={[styles.addMediaBtn, !mediaUploadEnabled && styles.addMediaBtnDisabled]}
                onPress={pickMedia}
              >
                <Ionicons name="add" size={34} color={mediaUploadEnabled ? '#DDD' : '#BBB'} />
                {!mediaUploadEnabled && (
                  <Text style={styles.disabledHint}>内测阶段暂未开放</Text>
                )}
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>

        <BreedPicker onSelect={setSelectedBreed} selectedBreed={selectedBreed || undefined} />

        <TextInput
          style={styles.descriptionInput}
          placeholder="写点什么吧..."
          multiline
          value={description}
          onChangeText={setDescription}
        />
      </ScrollView>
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
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  publishBtnText: {
    fontSize: 16,
    color: '#FF8C00',
    fontWeight: 'bold',
  },
  publishBtnTextDisabled: {
    color: '#999',
  },
  content: {
    paddingHorizontal: 20,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: '#F0F0F0',
    borderRadius: 8,
    padding: 4,
    marginBottom: 20,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6,
  },
  modeBtnActive: {
    backgroundColor: 'white',
  },
  modeBtnDisabled: {
    opacity: 0.55,
  },
  modeText: {
    color: '#666',
  },
  modeTextActive: {
    color: '#333',
    fontWeight: 'bold',
  },
  modeTextDisabled: {
    color: '#999',
  },
  mediaContainer: {
    flexDirection: 'row',
    marginBottom: 20,
    minHeight: 100,
  },
  mediaWrapper: {
    position: 'relative',
    marginRight: 10,
  },
  previewImage: {
    width: 100,
    height: 100,
    borderRadius: 8,
  },
  removeBtn: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: 'white',
    borderRadius: 10,
  },
  addMediaBtn: {
    width: 100,
    height: 100,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#F0F0F0',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addMediaBtnDisabled: {
    backgroundColor: '#F7F7F7',
    borderColor: '#E5E5E5',
  },
  disabledHint: {
    color: '#999',
    fontSize: 12,
    lineHeight: 16,
    marginTop: 4,
    textAlign: 'center',
    width: 82,
  },
  descriptionInput: {
    height: 150,
    textAlignVertical: 'top',
    fontSize: 16,
    padding: 10,
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    marginTop: 20,
  },
});

export default PublishScreen;
