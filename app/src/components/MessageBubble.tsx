import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { Message } from '../services/chat';

interface MessageBubbleProps {
  message: Message;
  isMine: boolean;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, isMine }) => {
  return (
    <View style={[styles.container, isMine ? styles.mineContainer : styles.otherContainer]}>
      <View style={[styles.bubble, isMine ? styles.mineBubble : styles.otherBubble]}>
        {message.type === 'text' ? (
          <Text style={[styles.text, isMine ? styles.mineText : styles.otherText]}>
            {message.content}
          </Text>
        ) : (
          <Image source={{ uri: message.content }} style={styles.image} />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 5,
    flexDirection: 'row',
    paddingHorizontal: 10,
  },
  mineContainer: {
    justifyContent: 'flex-end',
  },
  otherContainer: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '75%',
    padding: 10,
    borderRadius: 15,
  },
  mineBubble: {
    backgroundColor: '#0084FF',
    borderBottomRightRadius: 2,
  },
  otherBubble: {
    backgroundColor: '#E4E6EB',
    borderBottomLeftRadius: 2,
  },
  text: {
    fontSize: 16,
  },
  mineText: {
    color: 'white',
  },
  otherText: {
    color: 'black',
  },
  image: {
    width: 200,
    height: 150,
    borderRadius: 10,
    resizeMode: 'cover',
  },
});

export default MessageBubble;
