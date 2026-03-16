// src/components/RadioGroup.js
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

export function Radio({ label, selected, onPress, bold = false }) {
  return (
    <TouchableOpacity style={styles.radioWrap} onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected }}>
      <View style={[styles.outer, selected && styles.outerSelected]}>
        {selected ? <View style={styles.inner} /> : null}
      </View>
      <Text style={[styles.label, bold && { fontWeight: '700' }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function RadioGroup({ value, onChange, options }) {
  return (
    <View style={styles.group} accessibilityRole="radiogroup">
      {options.map(opt => (
        <Radio
          key={opt.value}
          label={opt.label}
          selected={value === opt.value}
          onPress={() => onChange(opt.value)}
          bold={opt.bold}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { flexDirection: 'row', alignItems: 'center', gap: 24, marginTop: 8, marginBottom: 10 },
  radioWrap: { flexDirection: 'row', alignItems: 'center' },
  outer: {
    width: 18, height: 18, borderRadius: 18, borderWidth: 2, borderColor: '#b09565',
    alignItems: 'center', justifyContent: 'center', marginRight: 8, backgroundColor: '#fff'
  },
  outerSelected: { borderColor: '#6d2323' },
  inner: { width: 10, height: 10, borderRadius: 10, backgroundColor: '#6d2323' },
  label: { color: '#333' }
});