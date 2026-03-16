// src/screens/LoginScreen.js
import React, { useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  StyleSheet,
  Alert,
  Platform,
  SafeAreaView,
  LayoutAnimation
} from 'react-native';
import { loginUser } from '../database/db';
import AdminDashboard from './AdminDashboard';
import P2PScreen from './P2PScreen';
import RadioGroup from '../components/RadioGroup';

const ROLES = [
  { label: 'As Client', value: 'client', bold: true },
  { label: 'As Admin',  value: 'admin',  bold: true }
];

const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim());

export default function LoginScreen({ onBack }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginAs, setLoginAs] = useState('client');
  const [status, setStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loggedUser, setLoggedUser] = useState(null);
  const [touched, setTouched] = useState({});

  const notify = (title, message) => {
    if (Platform.OS === 'web') window.alert(`${title}\n\n${message}`);
    else Alert.alert(title, message);
  };

  const handleLogin = async () => {
    if (submitting) return;

    // Quick client-side checks (keeps UX snappy)
    if (!isEmail(email)) {
      setTouched(t => ({ ...t, email: true }));
      return notify('Invalid Email', 'Please enter a valid email address.');
    }
    if (!password) {
      setTouched(t => ({ ...t, password: true }));
      return notify('Missing Password', 'Please enter your password.');
    }

    setSubmitting(true);
    setStatus('Authenticating...');

    try {
      const user = await loginUser({ email, password });
      if (!user) {
        setStatus('Invalid credentials');
        notify('Login Error', 'Please check your email and password.');
        return;
      }
      if (loginAs === 'admin' && user.role !== 'admin') {
        setStatus('Admin access denied');
        notify('Access Denied', 'This account does not have administrative privileges.');
        return;
      }

      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      if (user.role === 'admin' && loginAs === 'admin') setIsAdmin(true);
      else setLoggedUser(user);
    } catch (e) {
      setStatus('Login failed');
      notify('Error', e?.message || 'Unknown error');
    } finally {
      setSubmitting(false);
    }
  };

  if (isAdmin)
    return (
      <AdminDashboard
        onBack={() => setIsAdmin(false)}
        onLogout={() => {
          setIsAdmin(false);
          setLoggedUser(null);
        }}
      />
    );

  if (loggedUser) return <P2PScreen user={loggedUser} onLogout={() => setLoggedUser(null)} />;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Secure Access</Text>
        <Text style={styles.subtitle}>Sign in to access the P2P payment portal</Text>

        {/* Email */}
        <View style={styles.inputBox}>
          <Text style={styles.label}>Email Address</Text>
          <TextInput
            placeholder="name@domain.com"
            style={[
              styles.input,
              touched.email && !isEmail(email) && styles.inputError
            ]}
            value={email}
            onChangeText={setEmail}
            onFocus={() => setTouched(t => ({ ...t, email: true }))}
            autoCapitalize="none"
            keyboardType="email-address"
            returnKeyType="next"
          />
          {touched.email && (
            <Text style={[styles.hint, isEmail(email) ? styles.hintOk : styles.hintWarn]}>
              {isEmail(email) ? 'Email format looks valid.' : 'Enter a valid email address.'}
            </Text>
          )}
        </View>

        {/* Password */}
        <View style={styles.inputBox}>
          <Text style={styles.label}>Password</Text>
          <TextInput
            placeholder="••••••••"
            style={[styles.input, touched.password && !password && styles.inputError]}
            value={password}
            onChangeText={setPassword}
            onFocus={() => setTouched(t => ({ ...t, password: true }))}
            secureTextEntry
            returnKeyType="done"
          />
          {touched.password && (
            <Text style={[styles.hint, password ? styles.hintOk : styles.hintWarn]}>
              {password ? 'Password entered.' : 'Password is required.'}
            </Text>
          )}
        </View>

        {/* Access Mode — radio options */}
        <View style={styles.roleContainer}>
          <Text style={styles.label}>Access Mode</Text>
          <RadioGroup value={loginAs} onChange={setLoginAs} options={ROLES} />
        </View>

        {/* Status */}
        {!!status && <Text style={styles.statusText}>{status}</Text>}

        {/* CTA */}
        <TouchableOpacity
          style={[styles.btn, submitting && { opacity: 0.7 }]}
          onPress={handleLogin}
          disabled={submitting}
        >
          <Text style={styles.btnText}>{submitting ? 'VERIFYING...' : 'SIGN IN'}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backLink}>← Back to Portal</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // Compact, consistent with your redesigned landing
  container: { flex: 1, backgroundColor: '#f4eade', justifyContent: 'center', padding: 16 },
  card: {
    backgroundColor: 'white',
    padding: 18,
    borderRadius: 12,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center'
  },
  title: { fontSize: 20, fontWeight: '800', color: '#6d2323', textAlign: 'center' },
  subtitle: { fontSize: 12, color: '#888', textAlign: 'center', marginBottom: 16, marginTop: 4 },

  inputBox: { marginBottom: 12 },
  label: { fontSize: 10.5, fontWeight: 'bold', color: '#b09565', marginBottom: 5, textTransform: 'uppercase' },
  input: { borderBottomWidth: 1.5, borderBottomColor: '#eee', paddingVertical: 8, fontSize: 15, color: '#333' },
  inputError: { borderBottomColor: '#f5c6cb', backgroundColor: '#fff7f7' },

  hint: { fontSize: 10.5, marginTop: 6 },
  hintOk: { color: '#2e7d32' },
  hintWarn: { color: '#b00020' },

  roleContainer: { marginVertical: 12 },

  statusText: { color: '#6d2323', textAlign: 'center', fontSize: 12, marginBottom: 10, fontWeight: '600' },

  btn: {
    backgroundColor: '#6d2323',
    paddingVertical: 12,
    borderRadius: 9,
    alignItems: 'center',
    marginTop: 4
  },
  btnText: { color: 'white', fontWeight: 'bold', letterSpacing: 0.5, fontSize: 13 },
  backLink: { textAlign: 'center', marginTop: 14, color: '#888', fontSize: 12 }
});