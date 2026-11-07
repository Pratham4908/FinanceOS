import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/constants/theme';
import { lookupSgbTrancheStatus, SGB_TRANCHE_REGISTRY } from '@/lib/sgbTrancheCalendarTracker';

export const SgbTrancheCalendarCard: React.FC = () => {
  const { colors } = useTheme();
  const [selectedTranche, setSelectedTranche] = useState('2018-19 Series I');

  const report = lookupSgbTrancheStatus(selectedTranche, '2024-11-01');

  const popularTranches = [
    '2018-19 Series I',
    '2019-20 Series I',
    '2020-21 Series I',
  ];

  const getPhaseColor = (phase?: string) => {
    switch (phase) {
      case 'FULLY_MATURED_CLOSED':
        return '#64748B';
      case 'RBI_EARLY_EXIT_WINDOW_OPEN':
        return '#10B981';
      case 'PRIMARY_LOCK_UNDER_5_YRS':
      default:
        return '#F59E0B';
    }
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="calendar" size={20} color="#F59E0B" />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text }]}>SGB Tranche RBI Exit Calendar</Text>
          <Text style={[styles.subtitle, { color: colors.secondary }]}>
            Official RBI Series Registry & 5th Year Exit Window Tracker
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: `${getPhaseColor(report?.lifecyclePhase)}20` },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: getPhaseColor(report?.lifecyclePhase) },
            ]}
          >
            {report?.lifecyclePhase === 'RBI_EARLY_EXIT_WINDOW_OPEN'
              ? 'EXIT OPEN'
              : report?.lifecyclePhase === 'FULLY_MATURED_CLOSED'
              ? 'MATURED'
              : 'LOCKED'}
          </Text>
        </View>
      </View>

      <View style={styles.trancheSelectorRow}>
        {popularTranches.map((t) => (
          <TouchableOpacity
            key={t}
            style={[
              styles.trancheBtn,
              {
                borderColor: colors.border,
                backgroundColor: selectedTranche === t ? '#F59E0B20' : 'transparent',
              },
            ]}
            onPress={() => setSelectedTranche(t)}
          >
            <Text
              style={[
                styles.trancheBtnText,
                { color: selectedTranche === t ? '#F59E0B' : colors.text },
              ]}
            >
              {t.replace(' Series I', '')}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {report && (
        <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
          <View style={styles.statRow}>
            <Text style={[styles.statLabel, { color: colors.secondary }]}>Tranche / ISIN:</Text>
            <Text style={[styles.statValue, { color: colors.text, fontWeight: 'bold' }]}>
              {report.trancheSeriesId} ({report.isinCode})
            </Text>
          </View>
          <View style={styles.statRow}>
            <Text style={[styles.statLabel, { color: colors.secondary }]}>Original Issue Price:</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>
              ₹{report.originalPrice.toLocaleString()} / gram
            </Text>
          </View>
          <View style={styles.statRow}>
            <Text style={[styles.statLabel, { color: colors.secondary }]}>5th Year RBI Exit Window:</Text>
            <Text style={[styles.statValue, { color: report.isPastFifthYearWindow ? '#10B981' : '#F59E0B', fontWeight: 'bold' }]}>
              {report.fifthYearExitDate}
            </Text>
          </View>
          <View style={styles.statRow}>
            <Text style={[styles.statLabel, { color: colors.secondary }]}>8th Year Final Maturity:</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {report.finalMaturityDate}
            </Text>
          </View>
          <Text style={[styles.advisoryText, { color: colors.secondary }]}>
            {report.advisory}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginVertical: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F59E0B15',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  trancheSelectorRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  trancheBtn: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  trancheBtnText: {
    fontSize: 11,
    fontWeight: '600',
  },
  resultBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 4,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  statLabel: {
    fontSize: 12,
  },
  statValue: {
    fontSize: 12,
  },
  advisoryText: {
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 4,
    lineHeight: 16,
  },
});

