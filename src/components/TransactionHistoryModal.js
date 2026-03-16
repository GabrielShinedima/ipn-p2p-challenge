// src/components/TransactionHistoryModal.js
import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, Modal, TouchableOpacity, FlatList, StyleSheet, RefreshControl, Platform
} from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

const fmtAmount = (n) => `NAD ${Number(n || 0).toFixed(2)}`;
const fmtDate = (s) => new Date(s || Date.now()).toLocaleString();

export default function TransactionHistoryModal({
  visible,
  onClose,
  data = [],
  onRefresh,
  refreshing = false,
  clientName,
  clientId
}) {
  const [tab, setTab] = useState('ALL'); // ALL | SUCCESS | FAILED

  useEffect(() => {
    if (visible) setTab('ALL');
  }, [visible]);

  const filtered = useMemo(() => {
    if (tab === 'ALL') return data;
    return data.filter((t) => String(t.status).toUpperCase() === tab);
  }, [tab, data]);

  async function exportPdf() {
    const rows = filtered.map((t) => `
      <tr>
        <td>${fmtDate(t.created_at || t.timestamp)}</td>
        <td>${t.client_ref || t.clientReference || ''}</td>
        <td>${t.transaction_id || t.transactionId || ''}</td>
        <td>${t.status || ''}</td>
        <td>${fmtAmount(t.amount)}</td>
        <td>${t.receiver || t.receiverAccountNumber || ''}</td>
        <td>${t.bank || ''}</td>
      </tr>
    `).join('');

    const html = `
      <html><head>
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; color: #333; }
          h1 { font-size: 18px; margin: 0 0 6px 0; color: #6d2323; }
          h2 { font-size: 12px; margin: 0 0 16px 0; color: #555; }
          table { width: 100%; border-collapse: collapse; font-size: 11px; }
          th, td { border: 1px solid #e0e0e0; padding: 8px; }
          th { background: #f9f9f9; text-align: left; }
        </style>
      </head>
      <body>
        <h1>Transaction History</h1>
        <h2>Participant: ${clientName} (ID: ${clientId}) • View: ${tab}</h2>
        <table>
          <thead>
            <tr>
              <th>Date/Time</th>
              <th>Client Ref</th>
              <th>Txn ID</th>
              <th>Status</th>
              <th>Amount</th>
              <th>Receiver</th>
              <th>Bank</th>
            </tr>
          </thead>
          <tbody>${rows || `<tr><td colspan="7">No transactions</td></tr>`}</tbody>
        </table>
      </body></html>
    `;
    try {
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
    } catch {
      if (Platform.OS === 'web') window.alert('Failed to export PDF.');
    }
  }

  function Item({ item }) {
    const status = String(item.status || '').toUpperCase();
    const green = status === 'SUCCESS';
    const when = fmtDate(item.created_at || item.timestamp);
    const cref = item.client_ref || item.clientReference || '';
    const txid = item.transaction_id || item.transactionId || '';
    const recv = item.receiver || item.receiverAccountNumber || '';
    return (
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{fmtAmount(item.amount)}</Text>
          <Text style={styles.meta}>{when}</Text>
          <Text style={styles.meta}>Client Ref: {cref || '—'}</Text>
          <Text style={styles.meta}>Txn ID: {txid || '—'}</Text>
          <Text style={styles.meta}>To: {recv || '—'} {item.bank ? `• ${item.bank}` : ''}</Text>
        </View>
        <Text style={[styles.badge, { backgroundColor: green ? '#e8f5e9' : '#ffebee', color: green ? '#2e7d32' : '#b71c1c' }]}>
          {status || '—'}
        </Text>
      </View>
    );
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity activeOpacity={1} style={styles.sheet} onPress={() => {}}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.headerTitle}>My Transactions</Text>
            <View style={styles.tabs}>
              {['ALL', 'SUCCESS', 'FAILED'].map((t) => (
                <TouchableOpacity key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabActive]}>
                  <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <FlatList
            data={filtered}
            keyExtractor={(item, idx) => String(item.txn_id || item.transaction_id || item.transactionId || item.client_ref || item.clientReference || idx)}
            renderItem={({ item }) => <Item item={item} />}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            ListEmptyComponent={
              <View style={{ padding: 16, alignItems: 'center' }}>
                <Text style={{ color: '#999' }}>No transactions to display.</Text>
              </View>
            }
            contentContainerStyle={{ paddingBottom: 16 }}
          />

          <View style={styles.footer}>
            <TouchableOpacity style={styles.exportBtn} onPress={exportPdf}>
              <Text style={styles.exportText}>EXPORT PDF</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeText}>CLOSE</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '80%' },
  handle: { alignSelf: 'center', width: 46, height: 5, backgroundColor: '#e0e0e0', borderRadius: 10, marginVertical: 10 },
  header: { paddingHorizontal: 16, paddingBottom: 8 },
  headerTitle: { fontWeight: 'bold', color: '#6d2323', fontSize: 16 },
  tabs: { flexDirection: 'row', gap: 8, marginTop: 8 },
  tab: { borderWidth: 1, borderColor: '#eee', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 20 },
  tabActive: { backgroundColor: '#6d2323', borderColor: '#6d2323' },
  tabText: { color: '#6d2323', fontWeight: '600', fontSize: 11 },
  tabTextActive: { color: '#fff' },
  row: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f2f2f2' },
  title: { fontWeight: 'bold', color: '#333' },
  meta: { color: '#777', fontSize: 11 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, fontSize: 10, fontWeight: 'bold', marginLeft: 10 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', padding: 12, borderTopWidth: 1, borderTopColor: '#f2f2f2' },
  exportBtn: { paddingVertical: 12, paddingHorizontal: 16, borderWidth: 1.5, borderColor: '#6d2323', borderRadius: 10 },
  exportText: { color: '#6d2323', fontWeight: 'bold' },
  closeBtn: { paddingVertical: 12, paddingHorizontal: 16, backgroundColor: '#6d2323', borderRadius: 10 },
  closeText: { color: '#fff', fontWeight: 'bold' }
});