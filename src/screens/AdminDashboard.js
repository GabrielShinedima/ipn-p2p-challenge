// src/screens/AdminDashboard.js
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, Alert, Platform } from 'react-native';
import { getClientsWithRoles, updateClient, deleteClient, setUserRole } from '../database/db';

export default function AdminDashboard({ onBack, onLogout }) {
  const [all, setAll] = useState([]);
  const [q, setQ] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');

  const load = async () => {
    try {
      const rows = await getClientsWithRoles();
      setAll(rows);
    } catch (e) {
      AlertOrWeb('Error', e?.message ?? 'Failed to load clients');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return all;
    return all.filter(
      (r) =>
        (r.full_name || '').toLowerCase().includes(t) ||
        (r.email || '').toLowerCase().includes(t) ||
        (r.role || '').toLowerCase().includes(t)
    );
  }, [q, all]);

  const startEdit = (row) => {
    setEditingId(row.client_id);
    setEditName(row.full_name || '');
    setEditPhone(row.phone_number || '');
  };

  const saveEdit = async () => {
    try {
      await updateClient({ client_id: editingId, full_name: editName, phone_number: editPhone });
      setEditingId(null);
      setEditName('');
      setEditPhone('');
      await load();
      AlertOrWeb('Saved', 'Client updated successfully.');
    } catch (e) {
      AlertOrWeb('Update Failed', e?.message ?? 'Unknown error');
    }
  };

  const confirmDelete = (row) => {
    if (Platform.OS === 'web') {
      if (window.confirm(`Delete client "${row.full_name}"? This action is irreversible.`)) doDelete(row.client_id);
    } else {
      Alert.alert('Confirm', `Delete client "${row.full_name}"?`, [
        { text: 'Cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => doDelete(row.client_id) }
      ]);
    }
  };

  const doDelete = async (client_id) => {
    try {
      await deleteClient(client_id);
      await load();
      AlertOrWeb('Deleted', 'Client removed.');
    } catch (e) {
      AlertOrWeb('Delete Failed', e?.message ?? 'Unknown error');
    }
  };

  const makeAdmin = async (row) => {
    try {
      await setUserRole(row.client_id, 'admin');
      await load();
      AlertOrWeb('Role Updated', `"${row.full_name}" is now an admin.`);
    } catch (e) {
      AlertOrWeb('Failed', e?.message ?? 'Could not update role.');
    }
  };

  const demoteClient = async (row) => {
    try {
      await setUserRole(row.client_id, 'client');
      await load();
      AlertOrWeb('Role Updated', `"${row.full_name}" is now a client.`);
    } catch (e) {
      AlertOrWeb('Failed', e?.message ?? 'Could not update role.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.h1}>Admin Dashboard</Text>
        <View style={styles.topActions}>
          <TouchableOpacity style={[styles.topBtn, styles.logout]} onPress={onLogout}>
            <Text style={styles.topBtnText}>Logout</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.topBtn, styles.back]} onPress={onBack}>
            <Text style={styles.topBtnText}>Back</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.row}>
        <TextInput
          placeholder="Search by name, email or role…"
          style={styles.input}
          value={q}
          onChangeText={setQ}
        />
        <TouchableOpacity style={styles.reloadBtn} onPress={load}>
          <Text style={styles.reloadText}>Reload</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.client_id)}
        contentContainerStyle={{ paddingBottom: 40 }}
        renderItem={({ item }) => (
          <View style={styles.card}>
            {editingId === item.client_id ? (
              <>
                <Text style={styles.label}>Full Name</Text>
                <TextInput style={styles.input} value={editName} onChangeText={setEditName} />
                <Text style={styles.label}>Phone</Text>
                <TextInput style={styles.input} value={editPhone} onChangeText={setEditPhone} />
                <View style={styles.actionsRow}>
                  <TouchableOpacity style={[styles.btn, styles.saveBtn]} onPress={saveEdit}>
                    <Text style={styles.btnText}>Save</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.btn, styles.cancelBtn]}
                    onPress={() => setEditingId(null)}
                  >
                    <Text style={styles.btnText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <>
                <View style={styles.headerRow}>
                  <Text style={styles.name}>{item.full_name}</Text>
                  <Text style={[styles.roleBadge, item.role === 'admin' ? styles.admin : styles.client]}>
                    {item.role?.toUpperCase() || 'CLIENT'}
                  </Text>
                </View>
                <Text style={styles.meta}>{item.email}</Text>
                <Text style={styles.meta}>Phone: {item.phone_number || '—'}</Text>
                <Text style={styles.meta}>Account: {item.sender_account}</Text>
                <View style={styles.actionsRow}>
                  <TouchableOpacity style={[styles.btn, styles.editBtn]} onPress={() => startEdit(item)}>
                    <Text style={styles.btnText}>Edit</Text>
                  </TouchableOpacity>

                  {item.role !== 'admin' ? (
                    <TouchableOpacity style={[styles.btn, styles.promoteBtn]} onPress={() => makeAdmin(item)}>
                      <Text style={styles.btnText}>Make Admin</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity style={[styles.btn, styles.demoteBtn]} onPress={() => demoteClient(item)}>
                      <Text style={styles.btnText}>Demote</Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity style={[styles.btn, styles.deleteBtn]} onPress={() => confirmDelete(item)}>
                    <Text style={styles.btnText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No clients yet.</Text>}
      />
    </View>
  );
}

function AlertOrWeb(title, message) {
  if (Platform.OS === 'web') window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4eade', padding: 16, paddingTop: 8 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  h1: { fontSize: 22, color: '#6d2323', fontWeight: 'bold' },
  topActions: { flexDirection: 'row', gap: 8 },
  topBtn: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8 },
  logout: { backgroundColor: '#6b7280' },
  back: { backgroundColor: '#6d2323' },
  topBtnText: { color: '#fff', fontWeight: 'bold' },

  row: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 10 },
  input: { flex: 1, backgroundColor: '#fff', borderColor: '#ddd', borderWidth: 1, borderRadius: 8, padding: 12 },
  reloadBtn: { backgroundColor: '#6d2323', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 8 },
  reloadText: { color: '#fff', fontWeight: 'bold' },

  card: { backgroundColor: '#fff', borderRadius: 10, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: '#eee' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  roleBadge: { paddingVertical: 4, paddingHorizontal: 8, borderRadius: 6, color: '#fff', fontWeight: 'bold' },
  admin: { backgroundColor: '#1a7f37' },
  client: { backgroundColor: '#b09565' },

  name: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 2 },
  meta: { color: '#555' },
  label: { color: '#6d2323', marginTop: 6 },

  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  btn: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8 },
  editBtn: { backgroundColor: '#b09565' },
  promoteBtn: { backgroundColor: '#1a7f37' },
  demoteBtn: { backgroundColor: '#0f6ab4' },
  deleteBtn: { backgroundColor: '#a32020' },
  saveBtn: { backgroundColor: '#1a7f37' },
  cancelBtn: { backgroundColor: '#6b7280' },
  btnText: { color: '#fff', fontWeight: 'bold' },
  empty: { textAlign: 'center', color: '#666', marginTop: 20 }
});