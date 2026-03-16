// src/screens/RegisterScreen.js

import React, { useMemo, useRef, useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  StyleSheet,
  Alert,
  ScrollView,
  SafeAreaView,
  Modal,
  FlatList,
  ActivityIndicator,
  Platform,
  useWindowDimensions
} from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { registerUser } from '../database/db';

const BANKS = ['FNB Namibia', 'Bank Windhoek', 'Nedbank', 'Standard Bank', 'Letshego'];
const ACCOUNT_TYPES = ['Savings Account', 'Current Account', 'Business Account'];

// Web-safe alert helper (RN Alert can be swallowed on web)
function AlertOrWeb(title, message) {
  if (Platform.OS === 'web') window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}

// Simple validators
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim());
const onlyDigits = (v) => String(v || '').replace(/\D/g, '');
const isTenDigits = (v) => /^\d{10}$/.test(String(v || ''));
const strengthLabel = (pwd) => {
  const p = String(pwd || '');
  let score = 0;
  if (p.length >= 8) score++;
  if (/[A-Z]/.test(p)) score++;
  if (/[a-z]/.test(p)) score++;
  if (/\d/.test(p)) score++;
  if (/[^A-Za-z0-9]/.test(p)) score++;
  if (score >= 4) return { label: 'Strong', color: '#2e7d32' };
  if (score >= 2) return { label: 'Medium', color: '#b36b00' };
  return { label: 'Weak', color: '#b00020' };
};

export default function RegisterScreen({ onBack }) {
  const { width } = useWindowDimensions();
  const isCompact = width < 380;

  // --- Refs for better keyboard flow ---
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    bankName: 'Select Bank',
    accType: 'Select Account Type',
    bankAccount: ''
  });

  const [submitting, setSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [picker, setPicker] = useState({ visible: false, data: [], field: '', title: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [touched, setTouched] = useState({}); // track fields touched for hint visibility

  const openPicker = (field, data, title) =>
    setPicker({ visible: true, data, field, title });

  // Live validity
  const validity = useMemo(() => {
    const nameOk = String(formData.name || '').trim().length >= 3;
    const emailOk = isEmail(formData.email);
    const bankOk = !!formData.bankName && !formData.bankName.includes('Select');
    const accTypeOk = !!formData.accType && !formData.accType.includes('Select');
    const acctDigits = onlyDigits(formData.bankAccount);
    const acctOk = isTenDigits(acctDigits);
    const pwdOk = String(formData.password || '').length >= 6; // simple minimum
    return { nameOk, emailOk, bankOk, accTypeOk, acctOk, pwdOk, acctDigits };
  }, [formData]);

  const formReady =
    validity.nameOk &&
    validity.emailOk &&
    validity.bankOk &&
    validity.accTypeOk &&
    validity.acctOk &&
    validity.pwdOk;

  const handleRegister = async () => {
    if (!formReady) {
      return AlertOrWeb('Incomplete', 'Please fix the highlighted fields before continuing.');
    }
    setSubmitting(true);
    try {
      await registerUser({
        ...formData,
        bankAccount: validity.acctDigits // ensure numeric-only saved
      });
      setIsSuccess(true);
    } catch (error) {
      AlertOrWeb('Registration Failed', error?.message || 'Unknown error');
    } finally {
      setSubmitting(false);
    }
  };

  const fillSample = () => {
    // Quick demo helper (valid data)
    setFormData({
      name: 'Alex Morgan',
      email: 'alex.morgan@example.com',
      password: 'NamPay#2026',
      bankName: 'FNB Namibia',
      accType: 'Savings Account',
      bankAccount: '1234567890'
    });
    setTouched({ name: true, email: true, bankName: true, accType: true, bankAccount: true, password: true });
  };

  const printOfficialConfirmation = async () => {
    const currentDate = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });

    const html = `
      <html>
        <head>
          <style>
            body { font-family: 'Times New Roman', serif; color: #1a1a1a; padding: 20px; }
            .outer-border { border: 1px solid #6d2323; padding: 3px; }
            .inner-border { border: 4px double #6d2323; padding: 40px; position: relative; min-height: 850px; }
            .header { text-align: center; margin-bottom: 40px; border-bottom: 2px solid #6d2323; padding-bottom: 20px; }
            .bank-name { font-size: 28px; font-weight: bold; color: #6d2323; text-transform: uppercase; margin: 0; }
            .doc-title { font-size: 18px; color: #b09565; font-weight: bold; margin-top: 10px; text-transform: uppercase; }
            .date { text-align: right; font-weight: bold; margin-bottom: 30px; font-size: 14px; }
            .info-table { width: 100%; border-collapse: collapse; margin: 30px 0; background-color: #fff; }
            .info-table td { padding: 15px; border: 1px solid #ddd; font-size: 16px; }
            .label { background-color: #f9f9f9; font-weight: bold; color: #444; width: 40%; text-transform: uppercase; font-size: 12px; }
            .value { font-weight: bold; color: #000; font-size: 17px; }
            .statement { line-height: 1.6; margin-bottom: 30px; font-size: 15px; }
            .stamp-container { position: absolute; bottom: 80px; right: 60px; }
            .stamp {
              width: 140px; height: 140px; border: 3px dashed rgba(176, 149, 101, 0.7);
              border-radius: 50%; display: flex; flex-direction: column; align-items: center;
              justify-content: center; color: rgba(176, 149, 101, 0.7); transform: rotate(-12deg);
              font-weight: bold; text-align: center;
            }
            .footer { position: absolute; bottom: 40px; left: 40px; right: 40px; border-top: 1px solid #eee; padding-top: 15px; font-size: 10px; color: #888; text-align: center; }
          </style>
        </head>
        <body>
          <div class="outer-border">
            <div class="inner-border">
              <div class="header">
                <div class="bank-name">Namibia Payments Gateway</div>
                <div class="doc-title">Official Bank Account Confirmation</div>
              </div>

              <div class="date">DATE ISSUED: ${currentDate}</div>

              <p class="statement"><strong>TO WHOM IT MAY CONCERN,</strong></p>
              <p class="statement">
                This letter confirms that the following banking details have been provisioned and verified
                for use in person-to-person (P2P) payment flows on the secure platform.
              </p>

              <table class="info-table">
                <tr><td class="label">Full Name</td><td class="value">${formData.name}</td></tr>
                <tr><td class="label">Email Address</td><td class="value">${formData.email}</td></tr>
                <tr><td class="label">Bank Name</td><td class="value">${formData.bankName}</td></tr>
                <tr><td class="label">Account Type</td><td class="value">${formData.accType}</td></tr>
                <tr><td class="label">Account Number</td><td class="value" style="letter-spacing: 1px;">${formData.bankAccount}</td></tr>
              </table>

              <p class="statement">
                Please ensure all transactions are initiated using these verified details.
              </p>

              <div class="stamp-container">
                <div class="stamp">
                  <span style="font-size: 12px;">SYSTEM</span>
                  <span style="font-size: 16px; border-top: 1.5px solid; border-bottom: 1.5px solid; margin: 4px 0; padding: 2px 5px;">VERIFIED</span>
                  <span style="font-size: 9px;">PAYMENTS REGISTRY</span>
                </div>
              </div>

              <div class="footer">
                This document is computer-generated and is valid without a physical signature.
              </div>
            </div>
          </div>
        </body>
      </html>
    `;

    try {
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
    } catch (error) {
      AlertOrWeb('Error', 'Could not generate official document.');
    }
  };

  // ---- Success Screen ----
  if (isSuccess) {
    return (
      <SafeAreaView style={styles.successContainer}>
        <View style={styles.card}>
          <View style={styles.topRow}>
            <Text style={styles.title}>Participant Provisioned</Text>
            <TouchableOpacity onPress={printOfficialConfirmation} style={styles.printChip}>
              <Text style={styles.printChipText}>📄 Print</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.successSub}>
            A participant has been provisioned with verified banking details.
          </Text>

          <View style={styles.previewBox}>
            <Text style={styles.previewLabel}>IDENTIFICATION</Text>
            <Text style={styles.previewValue}>{formData.name}</Text>
            <Text style={styles.previewLabel}>BANKING DETAILS</Text>
            <Text style={styles.previewValue}>{formData.bankName} — {formData.bankAccount}</Text>
          </View>

          <TouchableOpacity style={styles.btn} onPress={onBack}>
            <Text style={styles.btnText}>BACK TO LOGIN</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ---- Registration Form ----
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f4eade' }}>
      <ScrollView
        contentContainerStyle={[styles.scrollContainer, { paddingHorizontal: isCompact ? 14 : 20 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          {/* Header with concise guidance */}
          <View style={styles.topRow}>
            <Text style={[styles.title, { fontSize: isCompact ? 18 : 20 }]}>
              Provision Participant
            </Text>

            {/* Demo helper: remove if you don't want it */}
            <TouchableOpacity onPress={fillSample} style={styles.sampleChip}>
              <Text style={styles.sampleChipText}>Fill Sample</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.pageLead}>
            Create a participant with verified banking details for P2P transaction scenarios.
            Required fields are validated in real time.
          </Text>

          {/* Identity */}
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>Identity</Text>
            <TextInput
              placeholder="Full Name (min 3 characters)"
              style={[styles.input, touched.name && !validity.nameOk && styles.inputError]}
              value={formData.name}
              onFocus={() => setTouched((t) => ({ ...t, name: true }))}
              onChangeText={(v) => setFormData({ ...formData, name: v })}
              accessibilityLabel="Full Name"
              returnKeyType="next"
              autoCapitalize="words"
              onSubmitEditing={() => emailRef.current?.focus()}
            />
            {touched.name && (
              <Text style={[styles.hint, validity.nameOk ? styles.hintOk : styles.hintWarn]}>
                {validity.nameOk ? 'Looks good.' : 'Name must be at least 3 characters.'}
              </Text>
            )}

            <TextInput
              ref={emailRef}
              placeholder="Email Address (e.g., user@example.com)"
              style={[styles.input, touched.email && !validity.emailOk && styles.inputError]}
              autoCapitalize="none"
              keyboardType="email-address"
              value={formData.email}
              onFocus={() => setTouched((t) => ({ ...t, email: true }))}
              onChangeText={(v) => setFormData({ ...formData, email: v })}
              accessibilityLabel="Email Address"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
            />
            {touched.email && (
              <Text style={[styles.hint, validity.emailOk ? styles.hintOk : styles.hintWarn]}>
                {validity.emailOk ? 'Valid email format.' : 'Enter a valid email address.'}
              </Text>
            )}
          </View>

          {/* Banking Details */}
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>Banking Details</Text>

            <TouchableOpacity
              style={[styles.input, touched.bankName && !validity.bankOk && styles.inputError, { justifyContent: 'space-between' }]}
              onPress={() => {
                setTouched((t) => ({ ...t, bankName: true }));
                openPicker('bankName', BANKS, 'Select Bank');
              }}
              accessibilityLabel="Select Bank"
            >
              <Text style={{ color: formData.bankName.includes('Select') ? '#999' : '#333' }}>
                {formData.bankName}
              </Text>
              <Text style={styles.arrow}>▼</Text>
            </TouchableOpacity>
            {touched.bankName && (
              <Text style={[styles.hint, validity.bankOk ? styles.hintOk : styles.hintWarn]}>
                {validity.bankOk ? 'Bank selected.' : 'Please select a bank.'}
              </Text>
            )}

            <TouchableOpacity
              style={[styles.input, touched.accType && !validity.accTypeOk && styles.inputError, { justifyContent: 'space-between' }]}
              onPress={() => {
                setTouched((t) => ({ ...t, accType: true }));
                openPicker('accType', ACCOUNT_TYPES, 'Account Type');
              }}
              accessibilityLabel="Select Account Type"
            >
              <Text style={{ color: formData.accType.includes('Select') ? '#999' : '#333' }}>
                {formData.accType}
              </Text>
              <Text style={styles.arrow}>▼</Text>
            </TouchableOpacity>
            {touched.accType && (
              <Text style={[styles.hint, validity.accTypeOk ? styles.hintOk : styles.hintWarn]}>
                {validity.accTypeOk ? 'Account type selected.' : 'Please select an account type.'}
              </Text>
            )}

            <View>
              <TextInput
                placeholder="10-Digit Account Number"
                keyboardType="numeric"
                style={[styles.input, touched.bankAccount && !validity.acctOk && styles.inputError]}
                value={formData.bankAccount}
                onFocus={() => setTouched((t) => ({ ...t, bankAccount: true }))}
                onChangeText={(v) => {
                  const digits = onlyDigits(v).slice(0, 10);
                  setFormData({ ...formData, bankAccount: digits });
                }}
                maxLength={10}
                accessibilityLabel="Account Number"
                returnKeyType="done"
              />
              <View style={styles.rightCounter}>
                <Text style={styles.counterText}>{(formData.bankAccount || '').length}/10</Text>
              </View>
            </View>
            {touched.bankAccount && (
              <Text style={[styles.hint, validity.acctOk ? styles.hintOk : styles.hintWarn]}>
                {validity.acctOk ? 'Account number validated (10 digits).' : 'Enter exactly 10 numeric digits.'}
              </Text>
            )}
          </View>

          {/* Security */}
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>Security</Text>

            <View style={{ position: 'relative' }}>
              <TextInput
                ref={passwordRef}
                placeholder="Password (min 6 characters)"
                secureTextEntry={!showPwd}
                style={[styles.input, touched.password && !validity.pwdOk && styles.inputError]}
                value={formData.password}
                onFocus={() => setTouched((t) => ({ ...t, password: true }))}
                onChangeText={(v) => setFormData({ ...formData, password: v })}
                accessibilityLabel="Password"
                returnKeyType="done"
              />
              <TouchableOpacity
                style={styles.revealBtn}
                onPress={() => setShowPwd((s) => !s)}
                accessibilityLabel="Toggle password visibility"
              >
                <Text style={{ color: '#6d2323', fontWeight: 'bold' }}>{showPwd ? 'HIDE' : 'SHOW'}</Text>
              </TouchableOpacity>
            </View>

            {touched.password && (
              <Text style={[styles.hint, validity.pwdOk ? styles.hintOk : styles.hintWarn]}>
                {validity.pwdOk
                  ? `Password looks OK (${strengthLabel(formData.password).label})`
                  : 'Password must be at least 6 characters.'}
              </Text>
            )}
            {touched.password && (
              <View style={styles.strengthBarWrap} accessibilityLabel="Password strength indicator">
                <View
                  style={[
                    styles.strengthBar,
                    {
                      backgroundColor: strengthLabel(formData.password).color,
                      width:
                        strengthLabel(formData.password).label === 'Strong'
                          ? '100%'
                          : strengthLabel(formData.password).label === 'Medium'
                          ? '66%'
                          : '33%'
                    }
                  ]}
                />
              </View>
            )}
          </View>

          {/* Submit */}
          <TouchableOpacity
            style={[styles.btn, !formReady && { opacity: 0.6 }]}
            onPress={handleRegister}
            disabled={submitting || !formReady}
          >
            {submitting ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.btnText}>CREATE PARTICIPANT</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={onBack} accessibilityLabel="Back to Login">
            <Text style={styles.cancelLink}>Back to Login</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Bottom-sheet picker */}
      <Modal visible={picker.visible} transparent animationType="slide">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setPicker({ ...picker, visible: false })}
        >
          <View style={[styles.modalContent, { maxHeight: isCompact ? '55%' : '45%' }]}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalHeader}>{picker.title}</Text>
            <FlatList
              data={picker.data}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalItem}
                  onPress={() => {
                    setFormData({ ...formData, [picker.field]: item });
                    setPicker({ ...picker, visible: false });
                  }}
                >
                  <Text style={styles.modalItemText}>{item}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: { padding: 20, flexGrow: 1, justifyContent: 'center' },
  successContainer: { flex: 1, backgroundColor: '#f4eade', justifyContent: 'center', padding: 20 },

  card: { backgroundColor: 'white', padding: 18, borderRadius: 14, elevation: 6, width: '100%', maxWidth: 560, alignSelf: 'center' },

  // Compact header row with utility chips
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },

  // Titles & lead
  title: { fontSize: 20, fontWeight: 'bold', color: '#6d2323', textAlign: 'left' },
  pageLead: { textAlign: 'left', color: '#6a6a6a', fontSize: 12, marginBottom: 12 },

  // Sections
  section: { marginBottom: 14 },
  sectionHeader: { fontSize: 11, fontWeight: 'bold', color: '#b09565', marginBottom: 8, textTransform: 'uppercase' },

  // Inputs
  input: {
    backgroundColor: '#fcfaf7',
    padding: 12,
    borderRadius: 10,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#eee',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  inputError: { borderColor: '#f5c6cb', backgroundColor: '#fff7f7' },

  arrow: { color: '#b09565', fontSize: 10 },

  // Hints
  hint: { fontSize: 11, marginTop: 2, marginBottom: 6 },
  hintOk: { color: '#2e7d32' },
  hintWarn: { color: '#b00020' },

  // Right-aligned counter overlay for account number
  rightCounter: { position: 'absolute', right: 10, top: 10 },
  counterText: { fontSize: 10, color: '#999' },

  // Reveal password button
  revealBtn: { position: 'absolute', right: 12, top: 10 },

  // Password strength bar
  strengthBarWrap: { height: 6, backgroundColor: '#eee', borderRadius: 4, overflow: 'hidden', marginTop: 6, marginBottom: 2 },
  strengthBar: { height: '100%' },

  // Buttons
  btn: { backgroundColor: '#6d2323', paddingVertical: 12, borderRadius: 10, alignItems: 'center', width: '100%', marginTop: 8 },
  btnText: { color: 'white', fontWeight: 'bold', fontSize: 13 },

  // Success UI
  printChip: { borderWidth: 1.5, borderColor: '#6d2323', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  printChipText: { color: '#6d2323', fontWeight: 'bold', fontSize: 12 },
  successSub: { color: '#666', marginBottom: 14, fontSize: 12 },

  previewBox: { backgroundColor: '#f9f9f9', padding: 12, borderRadius: 10, marginBottom: 16, borderLeftWidth: 4, borderLeftColor: '#b09565' },
  previewLabel: { fontSize: 10, color: '#999', fontWeight: 'bold' },
  previewValue: { fontSize: 14, fontWeight: 'bold', color: '#333', marginBottom: 6 },

  // Back link
  cancelLink: { textAlign: 'center', marginTop: 14, color: '#999' },

  // Modal (picker)
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: 'white', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 16 },
  modalHandle: { width: 40, height: 5, backgroundColor: '#e0e0e0', borderRadius: 10, alignSelf: 'center', marginBottom: 10 },
  modalHeader: { fontSize: 14, fontWeight: 'bold', color: '#b09565', textAlign: 'center', marginBottom: 10 },
  modalItem: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  modalItemText: { fontSize: 15, color: '#333', textAlign: 'center' },

  // Sample chip (demo helper)
  sampleChip: { borderWidth: 1, borderColor: '#b09565', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8 },
  sampleChipText: { color: '#b09565', fontWeight: 'bold', fontSize: 11 }
});
