// src/components/NotificationList.js
import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';

const IPN_MAROON = '#6d2323';

export default function NotificationList({ notifications }) {
  const renderItem = ({ item }) => (
    <View style={styles.item}>
      <View style={styles.statusDot} />
      <View style={styles.textContent}>
        <View style={styles.row}>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.time}>{new Date(item.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</Text>
        </View>
        <Text style={styles.message}>{item.message}</Text>
      </View>
    </View>
  );

  return (
    <FlatList
      data={notifications}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      ListEmptyComponent={<Text style={styles.empty}>No recent activity logs.</Text>}
    />
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', padding: 15, borderBottomWidth: 1, borderBottomColor: '#eee', backgroundColor: '#fff' },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: IPN_MAROON, marginTop: 5, marginRight: 12 },
  textContent: { flex: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontWeight: 'bold', fontSize: 14, color: '#333' },
  time: { fontSize: 10, color: '#999' },
  message: { fontSize: 12, color: '#666', marginTop: 4, lineHeight: 16 },
  empty: { textAlign: 'center', color: '#bbb', marginTop: 20, fontSize: 12 }
});