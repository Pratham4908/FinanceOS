import React, { useState } from 'react';
import { Pressable, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { SeniorCitizen194pModal } from './SeniorCitizen194pModal';
import * as Haptics from 'expo-haptics';

interface SeniorCitizen194pPillProps {
  compact?: boolean;
}

export function SeniorCitizen194pPill({ compact = false }: SeniorCitizen194pPillProps) {
  const { isLight } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);

  const styles = StyleSheet.create({
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: isLight ? '#ecfdf5' : '#064e3b',
      paddingHorizontal: compact ? 10 : 14,
      paddingVertical: compact ? 6 : 8,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: isLight ? '#a7f3d0' : '#059669',
    },
    text: {
      fontSize: compact ? 11 : 12,
      fontWeight: '700',
      color: isLight ? '#047857' : '#34d399',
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
        accessibilityLabel="Section 194P Senior Citizen 75+ ITR Exemption"
      >
        <Ionicons name="shield-checkmark" size={compact ? 12 : 14} color={isLight ? '#047857' : '#34d399'} />
        <Text style={styles.text}>Sec 194P Senior 75+</Text>
      </Pressable>

      <SeniorCitizen194pModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
      />
    </>
  );
}

export default SeniorCitizen194pPill;
