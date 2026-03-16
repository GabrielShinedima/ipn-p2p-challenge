import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function NotificationItem({ item }) {
  return (
    <View style={styles.container}>
      <View style={styles.dot} />
      <View style={styles.content}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.msg}>{item.message}</Text>
        <Text style={styles.time}>{new Date(item.createdAt).toLocaleTimeString()}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', padding: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#6d2323', marginTop: 5, marginRight: 10 },
  title: { fontWeight: 'bold', fontSize: 13, color: '#333' },
  msg: { fontSize: 12, color: '#666', marginTop: 2 },
  time: { fontSize: 10, color: '#bbb', marginTop: 4 }
});