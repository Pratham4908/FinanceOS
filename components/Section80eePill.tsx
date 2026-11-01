import React, { useState } from 'react';
import { Pressable, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { Section80eeModal } from './Section80eeModal';
import * as Haptics from 'expo-haptics';

interface Section80eePillProps {
  compact?: boolean;
}

export function Section80eePill({ compact = false }: Section80eePillProps) {
  const { isLight } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);

  const styles = StyleSheet.create({
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: isLight ? '#eef2ff' : '#1e1b4b',
      paddingHorizontal: compact ? 10 : 14,
      paddingVertical: compact ? 6 : 8,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: isLight ? '#c7d2fe' : '#4338ca',
    },
    text: {
      fontSize: compact ? 11 : 12,
      fontWeight: '700',
      color: isLight ? '#4338ca' : '#818cf8',
    },
  });

  return (
    <>
      <Pressable
        style={styles.pill}
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setModalVisible(true);
        }}
        accessibilityRole="button"
        accessibilityLabel="Section 80EE First-Time Home Buyer ₹50k Interest Deduction"
      >
        <Ionicons name="home" size={compact ? 12 : 14} color={isLight ? '#4338ca' : '#818cf8'} />
        <Text style={styles.text}>Sec 80EE Home ₹50k</Text>
      </Pressable>

      <Section80eeModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
      />
    </>
  );
}

export default Section80eePill;

