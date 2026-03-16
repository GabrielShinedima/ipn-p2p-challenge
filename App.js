import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, Text, ScrollView, SafeAreaView, Platform, StatusBar } from 'react-native';
import { initDatabase } from './src/database/db';
import ChooseAuthScreen from './src/screens/ChooseAuthScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import P2PScreen from './src/screens/P2PScreen';
import NotificationInbox from './src/screens/NotificationInbox';

// Debug Panel to monitor system events in real-time
function LogPanel({ logs }) {
  return (
    <View style={styles.logBox}>
      <Text style={styles.logTitle}>Debug Log</Text>
      <ScrollView>
        {logs.map((l, i) => (
          <Text key={i} style={l.type === 'error' ? styles.logError : styles.logText}>
            [{new Date().toLocaleTimeString()}] {l.message}
          </Text>
        ))}
      </ScrollView>
    </View>
  );
}

// Global Error Boundary to prevent white-screens during development
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { err: null };
  }
  static getDerivedStateFromError(error) { return { err: error }; }
  componentDidCatch(error, info) { 
    console.error('ErrorBoundary caught:', error, info); 
  }
  render() {
    if (this.state.err) {
      return (
        <View style={[styles.container, { padding: 24, justifyContent: 'center' }]}>
          <Text style={styles.h1}>App crashed</Text>
          <Text selectable style={styles.logError}>{String(this.state.err)}</Text>
          <TouchableOpacity onPress={() => this.setState({ err: null })}>
            <Text style={{marginTop: 20, color: '#6d2323', fontWeight: 'bold'}}>Try Reloading</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('CHOOSE');
  const [user, setUser] = useState(null);
  const [logs, setLogs] = useState([{ type: 'info', message: 'App starting…' }]);

  const log = useCallback((message, type = 'info') => {
    setLogs((prev) => [...prev, { type, message }]);
    console[type === 'error' ? 'error' : 'log'](message);
  }, []);

  // Handle successful authentication
  const handleLoginSuccess = (authenticatedUser) => {
    log(`Login successful for: ${authenticatedUser.full_name}`);
    setUser(authenticatedUser);
    setCurrentScreen('DASHBOARD');
  };

  // Initialize data layer on mount
  useEffect(() => {
    const startup = async () => {
      try {
        log('Initializing DB…');
        await initDatabase();
        log('DB initialized ✔');
      } catch (e) {
        log(`DB init failed: ${e?.message || e}`, 'error');
      }
    };
    startup();
  }, [log]);

  return (
    <ErrorBoundary>
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" />
        
        {/* Debug Log Panel - Visible on all screens for development tracking */}
        <LogPanel logs={logs} />
        
        <View style={{ flex: 1 }}>
            {/* 1. Auth Selection Screen */}
            {currentScreen === 'CHOOSE' && (
              <ChooseAuthScreen
                onLoginPress={() => setCurrentScreen('LOGIN')}
                onRegisterPress={() => setCurrentScreen('REGISTER')}
              />
            )}
            
            {/* 2. Login Logic */}
            {currentScreen === 'LOGIN' && (
              <LoginScreen 
                onBack={() => setCurrentScreen('CHOOSE')} 
                onLoginSuccess={handleLoginSuccess} 
              />
            )}
            
            {/* 3. Registration Logic */}
            {currentScreen === 'REGISTER' && (
              <RegisterScreen onBack={() => setCurrentScreen('CHOOSE')} />
            )}

            {/* 4. Main P2P Dashboard */}
            {currentScreen === 'DASHBOARD' && user && (
              <P2PScreen 
                user={user} 
                onLogout={() => { 
                  log('User logged out');
                  setUser(null); 
                  setCurrentScreen('CHOOSE'); 
                }}
                onViewAllNotifications={() => {
                  log('Navigating to Audit Logs');
                  setCurrentScreen('INBOX');
                }}
              />
            )}

            {/* 5. Audit Trail / Notification Inbox */}
            {currentScreen === 'INBOX' && user && (
              <NotificationInbox 
                user={user} 
                onBack={() => {
                  log('Returning to Dashboard');
                  setCurrentScreen('DASHBOARD');
                }} 
              />
            )}
        </View>
      </SafeAreaView>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#f4eade',
    paddingTop: Platform.OS === 'android' ? 25 : 0 
  },
  logBox: { 
    backgroundColor: '#fff', 
    borderColor: '#ddd', 
    borderWidth: 1, 
    margin: 10, 
    padding: 10, 
    borderRadius: 8, 
    maxHeight: 100 // Kept small to stay out of the way
  },
  logTitle: { fontWeight: 'bold', marginBottom: 4, color: '#333', fontSize: 10, textTransform: 'uppercase' },
  logText: { color: '#333', fontSize: 11, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' },
  logError: { color: '#b00020', fontSize: 11, fontWeight: 'bold' },
  h1: { fontSize: 22, color: '#6d2323', marginBottom: 8 }
});