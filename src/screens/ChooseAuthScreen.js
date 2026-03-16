// src/screens/ChooseAuthScreen.js
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar, SafeAreaView, Platform } from 'react-native';

export default function ChooseAuthScreen({ onLoginPress, onRegisterPress }) {
  const [selected, setSelected] = useState('login'); // login | register

  const continueAction = () => {
    if (selected === 'login') onLoginPress();
    else onRegisterPress();
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.content}>
        {/* HERO SECTION */}
        <View style={styles.hero}>
          <Text style={styles.kicker}>OFFICIAL SUBMISSION</Text>
          <Text style={styles.title}>Instant Payments Namibia</Text>
          <Text style={styles.subtitle}>Developer Integration Challenge</Text>
        </View>

        {/* CARD */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>P2P Payments Portal</Text>
          <Text style={styles.cardText}>
            Select how you'd like to proceed. You may start a P2P payment session or
            provision a new participant profile.
          </Text>

          {/* RADIO OPTIONS */}
          <View style={styles.optionsWrapper}>
            {/* Option 1 */}
            <TouchableOpacity
              style={[styles.option, selected === 'login' && styles.optionSelected]}
              onPress={() => setSelected('login')}
            >
              <View style={styles.radioCircle}>
                {selected === 'login' && <View style={styles.radioDot} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.optionTitle}>Start P2P Session</Text>
                <Text style={styles.optionSub}>
                  Access your participant dashboard and perform P2P transactions.
                </Text>
              </View>
            </TouchableOpacity>

            {/* Option 2 */}
            <TouchableOpacity
              style={[styles.option, selected === 'register' && styles.optionSelected]}
              onPress={() => setSelected('register')}
            >
              <View style={styles.radioCircle}>
                {selected === 'register' && <View style={styles.radioDot} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.optionTitle}>Create Participant</Text>
                <Text style={styles.optionSub}>
                  Provision a new participant with banking details.
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* CONTINUE BUTTON */}
          <TouchableOpacity style={styles.primaryBtn} onPress={continueAction}>
            <Text style={styles.primaryBtnText}>CONTINUE</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* FOOTER */}
      <Text style={styles.footer}>© 2026 Gabriel Shinedima • Senior Specialist Developer</Text>
    </SafeAreaView>
  );
}

const isWeb = Platform.OS === 'web';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fbf8f2' },

  content: {
    flex: 1,
    paddingHorizontal: isWeb ? 24 : 16,
    paddingTop: isWeb ? 10 : 8,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 920
  },

  /* HERO */
  hero: {
    marginBottom: 16
  },
  kicker: {
    backgroundColor: '#b09565',
    alignSelf: 'flex-start',
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 10,
    marginBottom: 8
  },
  title: {
    color: '#6d2323',
    fontSize: isWeb ? 22 : 20,
    fontWeight: '800'
  },
  subtitle: {
    color: '#6a5d4b',
    fontSize: 12,
    marginTop: 2
  },

  /* CARD */
  card: {
    backgroundColor: '#fff',
    padding: isWeb ? 16 : 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#eee',
    ...(isWeb
      ? { boxShadow: '0 1px 8px rgba(0,0,0,0.06)' }
      : { elevation: 3 }),
    marginTop: 6
  },
  cardTitle: {
    color: '#6d2323',
    fontWeight: '800',
    fontSize: 14,
    marginBottom: 6
  },
  cardText: {
    color: '#4f4f4f',
    fontSize: 12,
    marginBottom: 14,
    lineHeight: 17
  },

  /* OPTION RADIO LIST */
  optionsWrapper: {
    gap: 10,
    marginBottom: 16
  },

  option: {
    flexDirection: 'row',
    padding: 12,
    borderWidth: 1,
    borderColor: '#e0d8c8',
    borderRadius: 10,
    backgroundColor: '#faf8f3',
    alignItems: 'flex-start',
    gap: 10
  },
  optionSelected: {
    borderColor: '#6d2323',
    backgroundColor: '#f6eceb'
  },

  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#6d2323',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 8,
    backgroundColor: '#6d2323'
  },

  optionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6d2323'
  },
  optionSub: {
    fontSize: 11,
    color: '#7d7d7d',
    marginTop: 2,
    lineHeight: 16
  },

  /* CONTINUE BUTTON */
  primaryBtn: {
    backgroundColor: '#6d2323',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center'
  },
  primaryBtnText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 0.4
  },

  /* FOOTER */
  footer: {
    textAlign: 'center',
    paddingVertical: 10,
    color: '#a0a0a0',
    fontSize: 10
  }
});