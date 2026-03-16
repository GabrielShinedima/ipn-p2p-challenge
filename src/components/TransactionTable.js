import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';

export default function TransactionTable({ transactions }) {
  const renderItem = ({ item }) => (
    <View style={styles.row}>
      <View style={styles.cellMain}>
        <Text style={styles.refText}>{item.client_ref}</Text>
        <Text style={styles.dateText}>{new Date(item.created_at).toLocaleDateString()}</Text>
      </View>
      <View style={styles.cellRight}>
        <Text style={styles.amountText}>N$ {item.amount.toFixed(2)}</Text>
        <Text style={[styles.statusText, item.status === 'SUCCESS' ? styles.success : styles.error]}>
          {item.status}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Transaction History</Text>
      <FlatList
        data={transactions}
        keyExtractor={(item, index) => index.toString()}
        renderItem={renderItem}
        ListEmptyComponent={<Text style={styles.empty}>No recent transactions found.</Text>}
        scrollEnabled={false} 
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: 10 },
  title: { fontSize: 18, fontWeight: 'bold', color: '#6d2323', marginBottom: 15 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
  cellMain: { flex: 1 },
  cellRight: { alignItems: 'flex-end' },
  refText: { fontWeight: '600', color: '#333' },
  dateText: { fontSize: 12, color: '#999', marginTop: 2 },
  amountText: { fontWeight: 'bold', color: '#333' },
  statusText: { fontSize: 11, fontWeight: 'bold', marginTop: 2 },
  success: { color: '#1a7f37' },
  error: { color: '#a32020' },
  empty: { textAlign: 'center', color: '#999', marginTop: 20, fontStyle: 'italic' }
});