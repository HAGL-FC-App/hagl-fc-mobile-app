import React, { useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MobileLayout } from '../../../layouts/MobileLayout';
import { MobileHeader } from '../../../components/mobile/MobileHeader';
import { PlayerCard } from '../../../components/mobile/PlayerCard';
import { Skeleton } from '../../../components/common/Skeleton';
import { EmptyState } from '../../../components/common/EmptyState';
import { usePlayers } from '../../../hooks/usePlayers';
import { PlayerPosition } from '../../../types/models';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';

const POSITIONS: { key: 'ALL' | PlayerPosition; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'GK', label: 'Thủ môn' },
  { key: 'DF', label: 'Hậu vệ' },
  { key: 'MF', label: 'Tiền vệ' },
  { key: 'FW', label: 'Tiền đạo' },
];

export const TeamScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const [pos, setPos] = useState<'ALL' | PlayerPosition>('ALL');
  const [keyword, setKeyword] = useState('');
  const { data, isLoading, isError, refetch } = usePlayers();

  const filtered = (data ?? []).filter((p) => {
    const matchPos = pos === 'ALL' || p.position === pos;
    const q = keyword.trim().toLowerCase();
    const matchQuery =
      !q || p.name.toLowerCase().includes(q) || String(p.shirtNumber) === q;
    return matchPos && matchQuery;
  });

  return (
    <MobileLayout>
      <MobileHeader title="Đội tuyển" subtitle="CLB Hoàng Anh Gia Lai" />

      <View style={styles.topSection}>
        <View style={styles.clubCard}>
          <Text style={[TYPOGRAPHY.h3, { color: COLORS.textOnDark }]}>
            CLB Hoàng Anh Gia Lai
          </Text>
          <Text style={[TYPOGRAPHY.caption, { color: COLORS.primary, marginTop: 2 }]}>
            Thành lập 2001 • SVĐ Pleiku (12.000 chỗ)
          </Text>
        </View>

        <TextInput
          placeholder="Tìm kiếm theo tên hoặc số áo..."
          placeholderTextColor={COLORS.textSecondary}
          value={keyword}
          onChangeText={setKeyword}
          style={styles.searchInput}
        />

        <View style={styles.filterRow}>
          {POSITIONS.map((item) => {
            const active = pos === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                onPress={() => setPos(item.key)}
                style={[styles.chip, active && styles.activeChip]}
              >
                <Text
                  style={[
                    TYPOGRAPHY.caption,
                    { color: active ? COLORS.secondary : COLORS.textSecondary },
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {isLoading ? (
        <Skeleton count={2} />
      ) : isError ? (
        <EmptyState
          isError
          title="Không thể tải danh sách cầu thủ"
          description="Vui lòng thử lại sau."
          actionLabel="Thử lại"
          onAction={() => refetch()}
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={{ gap: 12 }}
          contentContainerStyle={{ padding: SPACING.md }}
          ListEmptyComponent={
            <EmptyState
              title="Không có cầu thủ phù hợp"
              description="Thử thay đổi bộ lọc vị trí hoặc từ khóa tìm kiếm."
            />
          }
          renderItem={({ item }) => (
            <PlayerCard
              player={item}
              onPress={() => navigation.navigate('PlayerDetail', { playerId: item.id })}
            />
          )}
        />
      )}
    </MobileLayout>
  );
};

const styles = StyleSheet.create({
  topSection: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
  },
  clubCard: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    marginBottom: 10,
  },
  searchInput: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.input,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    minHeight: 42,
    color: COLORS.textPrimary,
  },
  filterRow: {
    flexDirection: 'row',
    marginTop: 10,
    gap: 8,
    flexWrap: 'wrap',
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  activeChip: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
});
