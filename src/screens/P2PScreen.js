// src/screens/P2PScreen.js

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  Modal,
  FlatList,
  Platform,
  RefreshControl
} from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { saveTransaction, getTransactionHistory, addNotification } from '../database/db';
import { postP2PPayment } from '../api/p2pPayment'; // keep your current API import

const BANKS = ['FNB Namibia', 'Bank Windhoek', 'Nedbank', 'Standard Bank', 'Letshego'];
const ACCOUNT_TYPES = ['Savings Account', 'Current Account', 'Business Account'];

// Web-safe alert helper (RN Alert can be swallowed by browsers)
function AlertOrWeb(title, message) {
  if (Platform.OS === 'web') window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}

const fmtAmount = (n) => `NAD ${Number(n || 0).toFixed(2)}`;
const fmtDate = (s) => new Date(s || Date.now()).toLocaleString();
const onlyDigits = (v) => String(v || '').replace(/\D/g, '');

export default function P2PScreen({ user, onLogout, onViewAllNotifications }) {
  const [form, setForm] = useState({
    amount: '',
    receiver: '',
    bank: 'Select Bank',
    accType: 'Select Account Type',
    reference: '',
    currency: 'NAD'
  });

  const [touched, setTouched] = useState({});
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [txResult, setTxResult] = useState(null);
  const [picker, setPicker] = useState({ visible: false, data: [], field: '', title: '' });

  // Transactions modal state
  const [historyOpen, setHistoryOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState('ALL'); // ALL | SUCCESS | FAILED

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const tx = await getTransactionHistory(user.client_id);
    // sort newest first if not done already
    const sorted = [...tx].sort(
      (a, b) => new Date(b.created_at || b.timestamp || 0) - new Date(a.created_at || a.timestamp || 0)
    );
    setHistory(sorted);
  };

  const openPicker = (field, data, title) => setPicker({ visible: true, data, field, title });

  const makeClientReference = () => {
    const stamp = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
    return `REF-${stamp}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  };

  // ---------- Live validity & guidance ----------
  const validity = useMemo(() => {
    const amountNum = parseFloat(form.amount);
    const amountOk = Number.isFinite(amountNum) && amountNum > 0;
    const receiverDigits = onlyDigits(form.receiver);
    const receiverOk = /^\d{10}$/.test(receiverDigits);
    const ref = String(form.reference || '').trim();
    const refOk = ref.length > 0 && ref.length <= 50;
    const bankOk = !!form.bank && !form.bank.includes('Select');
    const accTypeOk = !!form.accType && !form.accType.includes('Select');
    return { amountNum, amountOk, receiverDigits, receiverOk, ref, refOk, bankOk, accTypeOk };
  }, [form]);

  const printReceipt = async () => {
    if (!txResult) return;
    const html = `
      <html>
        <head>
          <style>
            body { font-family: 'Helvetica', sans-serif; padding: 40px; color: #333; line-height: 1.4; }
            .header { text-align: center; border-bottom: 3px solid #6d2323; padding-bottom: 15px; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #6d2323; letter-spacing: 1px; }
            .content { margin-bottom: 30px; }
            .row { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #eee; }
            .label { color: #888; font-size: 11px; text-transform: uppercase; font-weight: 600; }
            .value { font-weight: bold; font-size: 13px; color: #000; text-align: right; }
            .amount-container { background: #fcfaf7; padding: 30px; text-align: center; margin: 20px 0; border: 1px solid #e0d0b0; border-radius: 12px; }
            .footer { text-align: center; font-size: 10px; color: #999; margin-top: 50px; border-top: 1px solid #eee; padding-top: 20px; }
            .status-success { color: #27ae60; font-weight: 900; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="logo">NAMPAY P2P</div>
            <div style="font-size: 12px; color: #b09565; font-weight: bold; margin-top: 5px;">TRANSACTION CONFIRMATION</div>
          </div>
          
          <div class="content">
            <div class="amount-container">
              <div class="label">Amount Transferred</div>
              <div style="font-size: 36px; font-weight: bold; color: #6d2323;">${form.currency} ${Number(txResult.amount).toFixed(2)}</div>
            </div>
            <div class="row"><span class="label">Status</span><span class="value status-success">${txResult.status}</span></div>
            <div class="row"><span class="label">Transaction ID</span><span class="value">${txResult.transactionId}</span></div>
            <div class="row"><span class="label">Client Reference</span><span class="value">${txResult.clientReference}</span></div>
            <div class="row"><span class="label">Payment Reference</span><span class="value">${txResult.reference}</span></div>
            <div class="row"><span class="label">Sender</span><span class="value">${user.full_name} (${user.sender_account})</span></div>
            <div class="row"><span class="label">To Bank</span><span class="value">${form.bank}</span></div>
            <div class="row"><span class="label">To Account</span><span class="value">${txResult.receiverAccountNumber}</span></div>
            <div class="row"><span class="label">Timestamp</span><span class="value">${new Date().toLocaleString()}</span></div>
          </div>

          <div style="background: #fdfdfd; padding: 20px; border-radius: 8px; font-size: 12px; border: 1px solid #eee; color: #555;">
            <strong>Confirmation Message:</strong><br/>
            ${txResult.message}
          </div>

          <div class="footer">
            This receipt is generated by the NamPay system. <br/>
            Reference: ${txResult.transactionId} | Client ID: ${user.client_id}
          </div>
        </body>
      </html>
    `;
    try {
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
    } catch (error) {
      AlertOrWeb('Error', 'Could not generate PDF receipt.');
    }
  };

  const handleTransfer = async () => {
    // Front-end completeness checks (API also validates)
    if (!validity.amountOk || !validity.receiverOk || !validity.refOk || !validity.bankOk || !validity.accTypeOk) {
      return AlertOrWeb('Incomplete', 'Please fix the highlighted fields before continuing.');
    }

    // Sanitize sender to numeric only (spec requires numeric, min length 10)
    const senderDigits = String(user.sender_account || '').replace(/\D/g, '');
    if (!/^\d{10}$/.test(senderDigits)) {
      return AlertOrWeb(
        'Invalid Sender Account',
        'Sender account must be exactly 10 digits. Please update your profile or use a valid account.'
      );
    }

    const clientReference = makeClientReference();
    setLoading(true);

    try {
      const requestBody = {
        clientReference,
        senderAccountNumber: senderDigits,
        receiverAccountNumber: validity.receiverDigits,
        amount: validity.amountNum,
        currency: form.currency,
        reference: validity.ref
      };

      const apiRes = await postP2PPayment(requestBody);

      if (apiRes.status === 'FAILED') {
        return AlertOrWeb(`Payment Failed (${apiRes.errorCode})`, apiRes.message);
      }

      const txToSave = {
        clientId: user.client_id,
        clientReference,
        transactionId: apiRes.transactionId,
        amount: validity.amountNum,
        status: apiRes.status,
        message: apiRes.message,
        receiver: validity.receiverDigits,
        bank: form.bank,
        accountType: form.accType
      };

      await saveTransaction(txToSave);

      const noteMsg = `Transfer of ${form.currency} ${validity.amountNum.toFixed(2)} to ${validity.receiverDigits} (${form.bank}) was processed successfully. Ref: ${clientReference}`;
      await addNotification(user.client_id, 'Transfer Successful', noteMsg);

      await loadData();

      setTxResult({
        status: apiRes.status,
        transactionId: apiRes.transactionId,
        clientReference,
        reference: validity.ref,
        message: apiRes.message,
        amount: validity.amountNum,
        receiverAccountNumber: validity.receiverDigits
      });
    } catch (e) {
      AlertOrWeb('Failed', e?.message || 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const closeSuccess = () => {
    setTxResult(null);
    setForm({
      amount: '',
      receiver: '',
      bank: 'Select Bank',
      accType: 'Select Account Type',
      reference: '',
      currency: 'NAD'
    });
    setTouched({});
  };

  // ----- Transactions modal helpers -----
  const filteredHistory = useMemo(() => {
    if (tab === 'ALL') return history;
    return history.filter(h => String(h.status || '').toUpperCase() === tab);
  }, [history, tab]);

  // ***** FIXED: Official A4 PDF for history export *****
  const exportHistoryPdf = async () => {
    const rows = filteredHistory.map((t) => {
      const when = fmtDate(t.created_at || t.timestamp);
      const cref = t.client_ref || t.clientReference || '';
      const txid = t.transaction_id || t.transactionId || '';
      const status = String(t.status || '').toUpperCase();
      const amount = fmtAmount(t.amount);
      const recv = t.receiver || t.receiverAccountNumber || '';
      const bank = t.bank || '';
      return `
        <tr>
          <td>${when}</td>
          <td>${cref || '—'}</td>
          <td>${txid || '—'}</td>
          <td>${status || '—'}</td>
          <td style="text-align:right;">${amount}</td>
          <td>${recv || '—'}</td>
          <td>${bank || '—'}</td>
        </tr>
      `;
    }).join('');

    const html = `
      <html>
      <head>
        <meta charset="utf-8" />
        <style>
          * { box-sizing: border-box; }
          html, body { height: 100%; }
          body {
            margin: 0; padding: 0;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, "Helvetica Neue", sans-serif;
            color: #222;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          @page {
            size: A4;
            margin: 18mm 16mm 18mm 16mm;
          }
          .header { text-align: center; margin-bottom: 12mm; }
          .brand { font-size: 18pt; font-weight: 700; color: #6d2323; letter-spacing: 0.5px; }
          .subtitle { font-size: 10pt; color: #6b6b6b; margin-top: 2mm; }
          .meta { margin-top: 1mm; font-size: 9pt; color: #888; }
          .divider { margin: 6mm 0 0 0; height: 2px; background: #6d2323; width: 100%; }
          table { width: 100%; border-collapse: collapse; margin-top: 10mm; font-size: 9.5pt; }
          th, td { border: 1px solid #dcdcdc; padding: 6px 8px; vertical-align: top; }
          th { text-align: left; background: #f7f5f0; color: #333; font-weight: 700; }
          tbody tr:nth-child(even) td { background: #fafafa; }
          .footer { margin-top: 10mm; font-size: 8.5pt; color: #777; text-align: center; }
          thead { display: table-header-group; }
          tfoot { display: table-footer-group; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="brand">Namibia Payments Gateway</div>
          <div class="subtitle">P2P Transaction History</div>
          <div class="meta">
            Participant: <strong>${user.full_name}</strong> (ID: ${user.client_id}) • View: <strong>${tab}</strong>
          </div>
          <div class="divider"></div>
        </div>

        <table>
          <thead>
            <tr>
              <th style="width: 23%">Date/Time</th>
              <th style="width: 17%">Client Ref</th>
              <th style="width: 17%">Txn ID</th>
              <th style="width: 10%">Status</th>
              <th style="width: 12%; text-align:right;">Amount</th>
              <th style="width: 11%">Receiver</th>
              <th style="width: 10%">Bank</th>
            </tr>
          </thead>
          <tbody>
            ${rows || `<tr><td colspan="7" style="text-align:center; color:#888;">No transactions to display.</td></tr>`}
          </tbody>
        </table>

        <div class="footer">
          This document is generated from the P2P Payments Portal. For audit, retain the Client Reference or Transaction ID.
        </div>
      </body>
      </html>
    `;
    try {
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
    } catch {
      AlertOrWeb('Error', 'Failed to export PDF.');
    }
  };

  const renderHistoryItem = ({ item }) => {
    const status = String(item.status || '').toUpperCase();
    const green = status === 'SUCCESS';
    const when = fmtDate(item.created_at || item.timestamp);
    const cref = item.client_ref || item.clientReference || '';
    const txid = item.transaction_id || item.transactionId || '';
    const recv = item.receiver || item.receiverAccountNumber || '';
    return (
      <View style={styles.hrow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.htitle}>{fmtAmount(item.amount)}</Text>
          <Text style={styles.hmeta}>{when}</Text>
          <Text style={styles.hmeta}>Client Ref: {cref || '—'}</Text>
          <Text style={styles.hmeta}>Txn ID: {txid || '—'}</Text>
          <Text style={styles.hmeta}>To: {recv || '—'} {item.bank ? `• ${item.bank}` : ''}</Text>
        </View>
        <Text style={[styles.hbadge, { backgroundColor: green ? '#e8f5e9' : '#ffebee', color: green ? '#2e7d32' : '#b71c1c' }]}>
          {status || '—'}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <View style={styles.header}>
          <Text style={styles.welcome}>Hello, {user.full_name}</Text>
          <TouchableOpacity onPress={onLogout}><Text style={styles.logout}>Logout</Text></TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>New P2P Transfer</Text>

          {/* Currency (fixed) + Sender account (read-only) */}
          <View style={[styles.input, { justifyContent: 'space-between' }]}>
            <Text style={{ color: '#666', fontWeight: '700' }}>Currency</Text>
            <Text style={{ color: '#333' }}>{form.currency}</Text>
          </View>
          <View style={[styles.input, { justifyContent: 'space-between' }]}>
            <Text style={{ color: '#666', fontWeight: '700' }}>Sender Account</Text>
            <Text style={{ color: '#333' }}>{user.sender_account}</Text>
          </View>

          {/* Amount */}
          <TextInput
            placeholder="Amount (NAD)"
            keyboardType="numeric"
            style={[
              styles.input,
              touched.amount && !validity.amountOk && styles.inputError
            ]}
            value={form.amount}
            onFocus={() => setTouched(t => ({ ...t, amount: true }))}
            onChangeText={(v) => setForm({ ...form, amount: v })}
          />
          {touched.amount && (
            <Text style={[styles.hint, validity.amountOk ? styles.hintOk : styles.hintWarn]}>
              {validity.amountOk
                ? (validity.amountNum > 50000
                    ? 'Amount entered is valid. Note: amounts over NAD 50,000 may be declined (Insufficient Funds) in the mock.'
                    : 'Amount looks valid.')
                : 'Enter a valid number greater than 0.'}
            </Text>
          )}

          {/* Receiver */}
          <View style={{ position: 'relative' }}>
            <TextInput
              placeholder="Receiver Account Number (10 digits)"
              keyboardType="number-pad"
              style={[
                styles.input,
                touched.receiver && !validity.receiverOk && styles.inputError
              ]}
              value={form.receiver}
              onFocus={() => setTouched(t => ({ ...t, receiver: true }))}
              onChangeText={(v) => {
                const d = onlyDigits(v).slice(0, 10);
                setForm({ ...form, receiver: d });
              }}
              maxLength={10}
            />
            <View style={styles.rightCounter}><Text style={styles.counterText}>{(form.receiver || '').length}/10</Text></View>
          </View>
          {touched.receiver && (
            <Text style={[styles.hint, validity.receiverOk ? styles.hintOk : styles.hintWarn]}>
              {validity.receiverOk ? 'Receiver account validated (10 digits).' : 'Enter exactly 10 numeric digits.'}
            </Text>
          )}

          {/* Reference */}
          <View style={{ position: 'relative' }}>
            <TextInput
              placeholder="Payment Reference (e.g., Lunch payment)"
              style={[
                styles.input,
                touched.reference && !validity.refOk && styles.inputError
              ]}
              value={form.reference}
              onFocus={() => setTouched(t => ({ ...t, reference: true }))}
              onChangeText={(v) => setForm({ ...form, reference: v.slice(0, 50) })}
              maxLength={50}
            />
            <View style={styles.rightCounter}><Text style={styles.counterText}>{(form.reference || '').length}/50</Text></View>
          </View>
          {touched.reference && (
            <Text style={[styles.hint, validity.refOk ? styles.hintOk : styles.hintWarn]}>
              {validity.refOk ? 'Reference captured.' : 'Reference is required (max 50 characters).'}
            </Text>
          )}

          {/* Bank */}
          <TouchableOpacity
            style={[
              styles.input,
              touched.bank && !validity.bankOk && styles.inputError
            ]}
            onPress={() => { setTouched(t => ({ ...t, bank: true })); openPicker('bank', BANKS, 'Select Bank'); }}
          >
            <Text style={{ color: form.bank.includes('Select') ? '#999' : '#333' }}>{form.bank}</Text>
            <Text style={styles.arrow}>▼</Text>
          </TouchableOpacity>
          {touched.bank && (
            <Text style={[styles.hint, validity.bankOk ? styles.hintOk : styles.hintWarn]}>
              {validity.bankOk ? 'Bank selected.' : 'Please select a bank.'}
            </Text>
          )}

          {/* Account Type */}
          <TouchableOpacity
            style={[
              styles.input,
              touched.accType && !validity.accTypeOk && styles.inputError
            ]}
            onPress={() => { setTouched(t => ({ ...t, accType: true })); openPicker('accType', ACCOUNT_TYPES, 'Account Type'); }}
          >
            <Text style={{ color: form.accType.includes('Select') ? '#999' : '#333' }}>{form.accType}</Text>
            <Text style={styles.arrow}>▼</Text>
          </TouchableOpacity>
          {touched.accType && (
            <Text style={[styles.hint, validity.accTypeOk ? styles.hintOk : styles.hintWarn]}>
              {validity.accTypeOk ? 'Account type selected.' : 'Please select an account type.'}
            </Text>
          )}

          <TouchableOpacity style={[styles.btn, (!validity.amountOk || !validity.receiverOk || !validity.refOk || !validity.bankOk || !validity.accTypeOk) && { opacity: 0.6 }]} onPress={handleTransfer} disabled={loading || !validity.amountOk || !validity.receiverOk || !validity.refOk || !validity.bankOk || !validity.accTypeOk}>
            {loading ? <ActivityIndicator color="white" /> : <Text style={styles.btnText}>SEND FUNDS</Text>}
          </TouchableOpacity>

          {/* Client history button */}
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#6d2323', marginTop: 10 }]}
            onPress={() => setHistoryOpen(true)}
          >
            <Text style={[styles.btnText, { color: '#6d2323' }]}>VIEW MY TRANSACTIONS</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.auditLink} onPress={onViewAllNotifications}>
            <Text style={styles.auditLinkText}>VIEW AUDIT LOGS</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Recent Activity</Text>
        {history.slice(0, 3).map((item, idx) => (
          <View key={idx} style={styles.historyItem}>
            <Text style={styles.historyText}>Sent NAD {item.amount} to {item.receiver}</Text>
            <Text style={styles.historyBank}>{item.bank} • {item.accountType}</Text>
          </View>
        ))}
      </ScrollView>

      {/* SUCCESS MODAL */}
      {txResult && (
        <View style={styles.overlay}>
          <View style={styles.successCard}>
            <Text style={styles.successIcon}>✅</Text>
            <Text style={styles.successTitle}>Transfer Complete</Text>

            <View style={styles.resContainer}>
              <View style={styles.resRow}>
                <Text style={styles.resLabel}>Status:</Text>
                <Text style={[styles.resValue, { color: '#27ae60' }]}>{txResult.status}</Text>
              </View>
              <View style={styles.resRow}>
                <Text style={styles.resLabel}>Transaction ID:</Text>
                <Text style={styles.resValue}>{txResult.transactionId}</Text>
              </View>
              <View style={styles.resRow}>
                <Text style={styles.resLabel}>Client Reference:</Text>
                <Text style={styles.resValue}>{txResult.clientReference}</Text>
              </View>
              <View style={styles.resRow}>
                <Text style={styles.resLabel}>Payment Reference:</Text>
                <Text style={styles.resValue}>{txResult.reference}</Text>
              </View>
              <View style={styles.resBox}>
                <Text style={styles.resMsg}>{txResult.message}</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.printBtn} onPress={printReceipt}>
              <Text style={styles.printBtnText}>📄 PRINT OFFICIAL RECEIPT</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.btn} onPress={closeSuccess}>
              <Text style={styles.btnText}>DONE</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* BOTTOM SHEET PICKER */}
      <Modal visible={picker.visible} transparent animationType="slide">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setPicker({ ...picker, visible: false })}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>{picker.title}</Text>
            <FlatList
              data={picker.data}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalItem}
                  onPress={() => { setForm({ ...form, [picker.field]: item }); setPicker({ ...picker, visible: false }); }}
                >
                  <Text style={styles.modalItemText}>{item}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Transactions bottom-sheet modal */}
      <Modal visible={historyOpen} transparent animationType="slide" onRequestClose={() => setHistoryOpen(false)}>
        <TouchableOpacity style={styles.hoverlay} activeOpacity={1} onPress={() => setHistoryOpen(false)}>
          <TouchableOpacity activeOpacity={1} style={styles.hsheet} onPress={() => {}}>
            <View style={styles.hhandle} />
            <View style={styles.hheader}>
              <Text style={styles.hheaderTitle}>My Transactions</Text>
              <View style={styles.htabs}>
                {['ALL', 'SUCCESS', 'FAILED'].map((t) => (
                  <TouchableOpacity key={t} onPress={() => setTab(t)} style={[styles.htab, tab === t && styles.htabActive]}>
                    <Text style={[styles.htabText, tab === t && styles.htabTextActive]}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <FlatList
              data={filteredHistory}
              keyExtractor={(item, idx) =>
                String(item.txn_id || item.transaction_id || item.transactionId || item.client_ref || item.clientReference || idx)}
              renderItem={renderHistoryItem}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={async () => {
                    setRefreshing(true);
                    await loadData();
                    setRefreshing(false);
                  }}
                />
              }
              ListEmptyComponent={
                <View style={{ padding: 16, alignItems: 'center' }}>
                  <Text style={{ color: '#999' }}>No transactions to display.</Text>
                </View>
              }
              contentContainerStyle={{ paddingBottom: 16 }}
            />

            <View style={styles.hfooter}>
              <TouchableOpacity style={styles.hexportBtn} onPress={exportHistoryPdf}>
                <Text style={styles.hexportText}>EXPORT PDF</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.hcloseBtn} onPress={() => setHistoryOpen(false)}>
                <Text style={styles.hcloseText}>CLOSE</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4eade' },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  welcome: { fontSize: 16, fontWeight: 'bold', color: '#6d2323' },
  logout: { color: '#b00020', fontWeight: 'bold', fontSize: 12 },
  card: { backgroundColor: 'white', padding: 20, borderRadius: 15, elevation: 4, marginBottom: 25 },
  cardTitle: { fontSize: 15, fontWeight: 'bold', marginBottom: 15, color: '#b09565' },

  input: {
    backgroundColor: '#fcfaf7',
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#eee',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  inputError: { borderColor: '#f5c6cb', backgroundColor: '#fff7f7' },

  arrow: { color: '#b09565', fontSize: 10 },

  hint: { fontSize: 11, marginBottom: 8 },
  hintOk: { color: '#2e7d32' },
  hintWarn: { color: '#b00020' },

  rightCounter: { position: 'absolute', right: 10, top: 12 },
  counterText: { fontSize: 10, color: '#999' },

  btn: { backgroundColor: '#6d2323', padding: 16, borderRadius: 10, alignItems: 'center', width: '100%', marginTop: 6 },
  btnText: { color: 'white', fontWeight: 'bold', fontSize: 14 },

  auditLink: { marginTop: 15, alignItems: 'center' },
  auditLinkText: { color: '#6d2323', fontWeight: '700', fontSize: 11, letterSpacing: 1 },

  printBtn: { backgroundColor: '#fff', padding: 14, borderRadius: 10, alignItems: 'center', width: '100%', borderWidth: 1.5, borderColor: '#6d2323', marginBottom: 12 },
  printBtnText: { color: '#6d2323', fontWeight: 'bold', fontSize: 13 },

  sectionTitle: { fontSize: 13, fontWeight: 'bold', marginBottom: 10, color: '#888', marginLeft: 5 },
  historyItem: { backgroundColor: 'white', padding: 15, borderRadius: 12, marginBottom: 10, borderLeftWidth: 5, borderLeftColor: '#b09565', elevation: 2 },
  historyText: { fontSize: 14, color: '#333', fontWeight: '700' },
  historyBank: { fontSize: 11, color: '#999', marginTop: 4 },

  // Success modal
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: 25 },
  successCard: { backgroundColor: 'white', padding: 25, borderRadius: 25, alignItems: 'center', width: '100%', elevation: 10, maxWidth: 450 },
  successIcon: { fontSize: 45, marginBottom: 10 },
  successTitle: { fontSize: 18, fontWeight: 'bold', color: '#6d2323', marginBottom: 15 },
  resContainer: { width: '100%', marginBottom: 20, backgroundColor: '#f9f9f9', padding: 15, borderRadius: 12, borderWidth: 1, borderColor: '#f0f0f0' },
  resRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  resLabel: { fontSize: 11, color: '#888', fontWeight: '600' },
  resValue: { fontSize: 11, color: '#333', fontWeight: '800' },
  resBox: { marginTop: 12, borderTopWidth: 1, borderTopColor: '#eee', paddingTop: 12 },
  resMsg: { fontSize: 12, color: '#555', lineHeight: 18, fontStyle: 'italic', textAlign: 'center' },

  // Picker modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: 'white', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 20, maxHeight: '45%', paddingBottom: 40 },
  modalHandle: { width: 35, height: 4, backgroundColor: '#e0e0e0', borderRadius: 10, alignSelf: 'center', marginBottom: 15 },
  modalTitle: { fontSize: 14, fontWeight: 'bold', color: '#b09565', textAlign: 'center', marginBottom: 10, textTransform: 'uppercase' },
  modalItem: { paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  modalItemText: { fontSize: 16, color: '#333', textAlign: 'center', fontWeight: '500' },

  // History modal (bottom sheet)
  hoverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  hsheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '80%' },
  hhandle: { alignSelf: 'center', width: 46, height: 5, backgroundColor: '#e0e0e0', borderRadius: 10, marginVertical: 10 },
  hheader: { paddingHorizontal: 16, paddingBottom: 8 },
  hheaderTitle: { fontWeight: 'bold', color: '#6d2323', fontSize: 16 },
  htabs: { flexDirection: 'row', gap: 8, marginTop: 8 },
  htab: { borderWidth: 1, borderColor: '#eee', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 20 },
  htabActive: { backgroundColor: '#6d2323', borderColor: '#6d2323' },
  htabText: { color: '#6d2323', fontWeight: '600', fontSize: 11 },
  htabTextActive: { color: '#fff' },
  hrow: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f2f2f2' },
  htitle: { fontWeight: 'bold', color: '#333' },
  hmeta: { color: '#777', fontSize: 11 },
  hbadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, fontSize: 10, fontWeight: 'bold', marginLeft: 10 },
  hfooter: { flexDirection: 'row', justifyContent: 'space-between', padding: 12, borderTopWidth: 1, borderTopColor: '#f2f2f2' },
  hexportBtn: { paddingVertical: 12, paddingHorizontal: 16, borderWidth: 1.5, borderColor: '#6d2323', borderRadius: 10 },
  hexportText: { color: '#6d2323', fontWeight: 'bold' },
  hcloseBtn: { paddingVertical: 12, paddingHorizontal: 16, backgroundColor: '#6d2323', borderRadius: 10 },
  hcloseText: { color: '#fff', fontWeight: 'bold' }
});