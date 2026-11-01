import React, { useState } from 'react';
import { Pressable, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { SpecialAllowancesModal } from './SpecialAllowancesModal';
import * as Haptics from 'expo-haptics';

interface SpecialAllowancesPillProps {
  compact?: boolean;
}

export function SpecialAllowancesPill({ compact = false }: SpecialAllowancesPillProps) {
  const { isLight } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);

  const styles = StyleSheet.create({
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: isLight ? '#f0f9ff' : '#082f49',
      paddingHorizontal: compact ? 10 : 14,
      paddingVertical: compact ? 6 : 8,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: isLight ? '#bae6fd' : '#0369a1',
    },
    text: {
      fontSize: compact ? 11 : 12,
      fontWeight: '700',
      color: isLight ? '#0369a1' : '#38bdf8',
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
        accessibilityLabel="Section 10(14) Children Education Allowance Exemption"
      >
        <Ionicons name="school" size={compact ? 12 : 14} color={isLight ? '#0369a1' : '#38bdf8'} />
        <Text style={styles.text}>Sec 10(14) Allowance</Text>
      </Pressable>

      <SpecialAllowancesModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
      />
    </>
  );
}

export default SpecialAllowancesPill;
