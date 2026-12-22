import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Bell, Trophy } from 'lucide-react-native';
import { MobileLayout } from '../../../layouts/MobileLayout';
import { MobileHeader } from '../../../components/mobile/MobileHeader';
import { MatchCard } from '../../../components/mobile/MatchCard';
import { Skeleton } from '../../../components/common/Skeleton';
import { EmptyState } from '../../../components/common/EmptyState';
import { useMatches } from '../../../hooks/useMatches';
import { useNotificationStore } from '../../../store/notificationStore';
import { cancelMatchReminder, scheduleMatchReminder } from '../../../services/notificationService';
import { Match, MatchStatus } from '../../../types/models';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';

const FILTERS: { key: 'ALL' | MatchStatus; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'LIVE', label: 'Trực tiếp (LIVE)' },
  { key: 'UPCOMING', label: 'Sắp diễn ra' },
  { key: 'FINISHED', label: 'Đã kết thúc' },
];

export const MatchesScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const [filter, setFilter] = useState<'ALL' | MatchStatus>('ALL');
  const [competitionFilter, setCompetitionFilter] = useState<string>('ALL');
  const { data, isLoading, isError, refetch } = useMatches();
  const { remindedMatchIds, toggleMatchReminder, showToast } = useNotificationStore();

  const competitions = useMemo(() => {
    const names = Array.from(new Set((data ?? []).map((m) => m.competition).filter(Boolean)));
    return ['ALL', ...names];
  }, [data]);

  const filtered = (data ?? []).filter((m) => {
    const matchStatus = filter === 'ALL' || m.status === filter;
    const matchComp = competitionFilter === 'ALL' || m.competition === competitionFilter;
    return matchStatus && matchComp;
  });

  const handleToggleReminder = async (match: Match) => {
    const isReminded = remindedMatchIds.includes(match.id);
    try {
      if (isReminded) {
        await cancelMatchReminder(match.id);
      } else {
        await scheduleMatchReminder(match);
      }
      toggleMatchReminder(match.id);
      showToast(isReminded ? 'Đã hủy nhắc nhở trận đấu' : 'Đã lưu nhắc nhở trận đấu');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Không thể cập nhật nhắc nhở',
        'ERROR'
      );
    }
  };

  return (
    <MobileLayout>
      <MobileHeader
        title="Trận Đấu"
        subtitle="HAGL FC"
        onProfilePress={() => navigation.navigate('AccountTab')}
        rightSlot={
          <TouchableOpacity onPress={() => navigation.navigate('Notifications')} style={{ padding: 6 }}>
            <Bell color={COLORS.textPrimary} size={20} />
          </TouchableOpacity>
        }
      />

      <View style={styles.topWrap}>
        <View style={styles.headingRow}>
          <View style={styles.goldBar} />
          <Text style={TYPOGRAPHY.h2}>Lịch & Kết quả Trận Đấu</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                onPress={() => setFilter(f.key)}
                style={[styles.chip, active && styles.activeChip]}
              >
                {f.key === 'LIVE' ? <View style={styles.liveDot} /> : null}
                <Text
                  style={[
                    TYPOGRAPHY.caption,
                    { fontWeight: '700', color: active ? '#FFFFFF' : COLORS.textPrimary },
                  ]}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {competitions.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.compRow}
          >
            <Text style={styles.compLabel}>GIẢI ĐẤU:</Text>
            {competitions.map((comp) => {
              const active = competitionFilter === comp;
              return (
                <TouchableOpacity
                  key={comp}
                  onPress={() => setCompetitionFilter(comp)}
                  style={[styles.compChip, active && styles.compChipActive]}
                >
                  {active ? <Trophy color={COLORS.textPrimary} size={12} /> : null}
                  <Text
                    style={[
                      styles.compChipText,
                      active && { color: COLORS.textPrimary, fontWeight: '700' },
                    ]}
                  >
                    {comp === 'ALL' ? 'Tất cả giải' : comp}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : null}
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
              isReminded={remindedMatchIds.includes(match.id)}
              onToggleReminder={() => void handleToggleReminder(match)}
              onPress={() => navigation.navigate('MatchDetail', { matchId: match.id })}
            />
          ))}
        </ScrollView>
      )}
    </MobileLayout>
  );
};

const styles = StyleSheet.create({
  topWrap: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xs,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  goldBar: {
    width: 4,
    height: 20,
    borderRadius: 2,
    backgroundColor: COLORS.primary,
  },
  filterRow: {
    gap: 8,
    paddingBottom: 10,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceMuted,
  },
  activeChip: {
    backgroundColor: COLORS.textPrimary,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.danger,
  },
  compRow: {
    alignItems: 'center',
    gap: 8,
    paddingBottom: 6,
  },
  compLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  compChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  compChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  compChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  list: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xl,
  },
});
