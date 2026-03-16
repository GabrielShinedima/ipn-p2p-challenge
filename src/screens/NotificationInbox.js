import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, FlatList, StatusBar } from 'react-native';
import { getNotifications } from '../database/db';

const IPN_MAROON = '#6d2323';
const IPN_GOLD = '#b09565';

export default function NotificationInbox({ user, onBack }) {
  const [activities, setActivities] = useState([]);

  useEffect(() => {
    const loadLogs = async () => {
      const data = await getNotifications(user.client_id);
      setActivities(data);
    };
    loadLogs();
  }, [user.client_id]);

  const renderActivityItem = ({ item }) => (
    <View style={styles.logCard}>
      <View style={[styles.indicator, { backgroundColor: item.title.includes('Successful') ? '#27ae60' : IPN_GOLD }]} />
      <View style={styles.logContent}>
        <View style={styles.logHeader}>
          <Text style={styles.logTitle}>{item.title}</Text>
          <Text style={styles.logTime}>{new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
        </View>
        <Text style={styles.logMessage}>{item.message}</Text>
        <Text style={styles.logDate}>{new Date(item.createdAt).toDateString()}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Activity Audit Log</Text>
        <View style={{ width: 50 }} />
      </View>
      <FlatList
        data={activities}
        keyExtractor={(item) => item.id}
        renderItem={renderActivityItem}
        contentContainerStyle={{ padding: 20 }}
        ListEmptyComponent={<Text style={{ textAlign: 'center', marginTop: 50, color: '#999' }}>No logs recorded yet.</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fcfaf7' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' },
  headerTitle: { fontSize: 16, fontWeight: 'bold', color: IPN_MAROON },
  backBtnText: { color: IPN_MAROON, fontWeight: 'bold' },
  logCard: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, marginBottom: 12, elevation: 2, overflow: 'hidden' },
  indicator: { width: 6 },
  logContent: { flex: 1, padding: 15 },
  logHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  logTitle: { fontWeight: 'bold', fontSize: 14 },
  logTime: { fontSize: 10, color: '#999' },
  logMessage: { fontSize: 13, color: '#666' },
  logDate: { fontSize: 9, color: '#bbb', marginTop: 8 }
});