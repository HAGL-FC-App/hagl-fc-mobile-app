import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MobileLayout } from '../../../layouts/MobileLayout';
import { MobileHeader } from '../../../components/mobile/MobileHeader';
import { MatchCard } from '../../../components/mobile/MatchCard';
import { Skeleton } from '../../../components/common/Skeleton';
import { EmptyState } from '../../../components/common/EmptyState';
import { useMatches } from '../../../hooks/useMatches';
import { MatchStatus } from '../../../types/models';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';

const FILTERS: { key: 'ALL' | MatchStatus; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'LIVE', label: 'Trực tiếp' },
  { key: 'UPCOMING', label: 'Sắp diễn ra' },
  { key: 'FINISHED', label: 'Đã kết thúc' },
];

export const MatchesScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const [filter, setFilter] = useState<'ALL' | MatchStatus>('ALL');
  const { data, isLoading, isError, refetch } = useMatches();

  const filtered = (data ?? []).filter((m) => filter === 'ALL' || m.status === filter);

  return (
    <MobileLayout>
      <MobileHeader title="Trận đấu" />
      <View style={styles.filterRow}>
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <TouchableOpacity
              key={f.key}
              onPress={() => setFilter(f.key)}
              style={[styles.chip, active && styles.activeChip]}
            >
              <Text
                style={[
                  TYPOGRAPHY.caption,
                  { color: active ? COLORS.secondary : COLORS.textSecondary },
                ]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {isLoading ? (
        <Skeleton count={3} />
      ) : isError ? (
        <EmptyState
          isError
          title="Không thể tải dữ liệu trận đấu"
          description="Vui lòng kiểm tra kết nối mạng và thử lại."
          actionLabel="Thử lại"
          onAction={() => refetch()}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Chưa có trận đấu phù hợp"
          description="Hiện không có trận đấu nào thuộc bộ lọc đã chọn."
        />
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {filtered.map((match) => (
            <MatchCard
              key={match.id}
              match={match}
              onPress={() => navigation.navigate('MatchDetail', { matchId: match.id })}
            />
          ))}
        </ScrollView>
      )}
    </MobileLayout>
  );
};

const styles = StyleSheet.create({
  filterRow: {
    flexDirection: 'row',
    padding: SPACING.md,
    gap: 8,
    flexWrap: 'wrap',
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  activeChip: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  list: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.lg,
  },
});
