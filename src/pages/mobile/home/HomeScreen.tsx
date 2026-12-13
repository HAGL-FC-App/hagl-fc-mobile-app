import React from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Bell } from 'lucide-react-native';
import { MobileLayout } from '../../../layouts/MobileLayout';
import { MobileHeader } from '../../../components/mobile/MobileHeader';
import { MatchCard } from '../../../components/mobile/MatchCard';
import { Skeleton } from '../../../components/common/Skeleton';
import { EmptyState } from '../../../components/common/EmptyState';
import { useMatches, useNews, useStories } from '../../../hooks/useMatches';
import { useAuth } from '../../../hooks/useAuth';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';
import { formatDateTime } from '../../../utils/formatDate';

export const HomeScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { user } = useAuth();
  const matchesQuery = useMatches();
  const storiesQuery = useStories();
  const newsQuery = useNews();

  const heroMatch = matchesQuery.data?.[0];

  return (
    <MobileLayout>
      <MobileHeader
        title="HAGL Fan Club"
        subtitle={user ? `Chào ${user.fullName}!` : 'Chào Fan HAGL!'}
        rightSlot={
          <TouchableOpacity onPress={() => navigation.navigate('Notifications')}>
            <Bell color={COLORS.primary} size={22} />
          </TouchableOpacity>
        }
      />

      <ScrollView contentContainerStyle={styles.container}>
        {/* Khoanh khac Pleiku (Stories - Section 3.1) */}
        <Text style={[TYPOGRAPHY.h3, styles.sectionTitle]}>Khoảnh khắc Pleiku</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.storiesRow}>
          {storiesQuery.data?.map((story) => (
            <TouchableOpacity
              key={story.id}
              style={styles.storyCard}
              onPress={() => navigation.navigate('MomentDetail', { story })}
            >
              <Image source={{ uri: story.mediaUrl }} style={styles.storyImg} />
              <Text style={styles.storyLabel} numberOfLines={1}>
                {story.title}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Hero Match (Section 3.1) */}
        <Text style={[TYPOGRAPHY.h3, styles.sectionTitle]}>Trận đấu nổi bật</Text>
        {matchesQuery.isLoading ? (
          <Skeleton count={1} />
        ) : matchesQuery.isError ? (
          <EmptyState
            isError
            title="Không thể tải trận đấu"
            description="Kiểm tra kết nối Internet và thử lại."
            actionLabel="Thử lại"
            onAction={() => matchesQuery.refetch()}
          />
        ) : heroMatch ? (
          <MatchCard
            match={heroMatch}
            onPress={() => navigation.navigate('MatchDetail', { matchId: heroMatch.id })}
          />
        ) : null}

        {/* Banner chuong trinh hoi vien / Store (Section 3.1) */}
        <TouchableOpacity
          style={styles.bannerCard}
          activeOpacity={0.9}
          onPress={() => navigation.navigate('ShopTab')}
        >
          <Text style={[TYPOGRAPHY.caption, { color: COLORS.primary }]}>
            HỘI VIÊN FC • BẢN SẮC PHỐ NÚI
          </Text>
          <Text style={[TYPOGRAPHY.h2, { color: COLORS.textOnDark, marginTop: 4 }]}>
            Đồng hành cùng đội bóng phố Núi
          </Text>
          <Text style={[TYPOGRAPHY.body, { color: '#CBD5E1', marginTop: 4 }]}>
            Khám phá áo đấu chính hãng mùa giải mới tại HAGL Store →
          </Text>
        </TouchableOpacity>

        {/* News (Section 3.1) */}
        <Text style={[TYPOGRAPHY.h3, styles.sectionTitle]}>Tin tức mới nhất</Text>
        {newsQuery.isLoading ? (
          <Skeleton count={2} />
        ) : (
          newsQuery.data?.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.newsCard}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('NewsDetail', { news: item })}
            >
              <Image source={{ uri: item.thumbnail }} style={styles.newsImage} />
              <View style={styles.newsBody}>
                <Text style={[TYPOGRAPHY.caption, { color: COLORS.primaryDark }]}>
                  {item.category} • {item.sourceRef}
                </Text>
                <Text style={[TYPOGRAPHY.h3, { marginTop: 4 }]}>{item.title}</Text>
                <Text style={[TYPOGRAPHY.caption, { marginTop: 6 }]}>
                  {formatDateTime(item.publishedAt)}
                </Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </MobileLayout>
  );
};

const styles = StyleSheet.create({
  container: { padding: SPACING.md },
  sectionTitle: { marginBottom: SPACING.sm, marginTop: SPACING.xs },
  storiesRow: { marginBottom: SPACING.md },
  storyCard: {
    width: 104,
    marginRight: 10,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  storyImg: {
    width: '100%',
    height: 112,
    borderRadius: 12,
  },
  storyLabel: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  bannerCard: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.card,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  newsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  newsImage: { width: '100%', height: 160 },
  newsBody: { padding: SPACING.md },
});
