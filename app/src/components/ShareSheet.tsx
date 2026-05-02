import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Clipboard, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useToast } from './Toast';

interface ShareSheetProps {
  visible: boolean;
  onClose: () => void;
  shareUrl: string;
}

const ShareSheet: React.FC<ShareSheetProps> = ({ visible, onClose, shareUrl }) => {
  const { showToast } = useToast();

  const copyToClipboard = () => {
    Clipboard.setString(shareUrl);
    showToast('链接已复制到剪贴板');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.blur} onPress={onClose} />
        <View style={styles.content}>
          <Text style={styles.title}>分享至</Text>
          <View style={styles.options}>
            <TouchableOpacity style={styles.option} onPress={copyToClipboard}>
              <View style={styles.iconContainer}>
                <Ionicons name="link" size={30} color="#333" />
              </View>
              <Text style={styles.optionText}>复制链接</Text>
            </TouchableOpacity>
            {/* Add more options like Wechat, etc. here later */}
          </View>
          <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
            <Text style={styles.cancelText}>取消</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  blur: {
    flex: 1,
  },
  content: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
  },
  options: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 30,
  },
  option: {
    alignItems: 'center',
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F0F0F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  optionText: {
    fontSize: 12,
    color: '#666',
  },
  cancelBtn: {
    paddingVertical: 15,
    borderTopWidth: 1,
    borderTopColor: '#EEE',
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 16,
    color: '#333',
  },
});

export default ShareSheet;
