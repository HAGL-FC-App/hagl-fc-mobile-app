import React from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Bell, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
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

const BANNERS = [
  {
    eyebrow: 'HỘI VIÊN FC • BẢN SẮC PHỐ NÚI',
    title: 'Đồng hành cùng đội bóng phố Núi',
    description: 'Khám phá áo đấu chính hãng mùa giải mới tại HAGL Store.',
    action: 'Mở cửa hàng',
    target: 'ShopTab',
  },
  {
    eyebrow: 'HAGL FAN CLUB',
    title: 'Sẵn sàng cho ngày hội Pleiku',
    description: 'Xem lịch thi đấu và đặt nhắc nhở cho trận tiếp theo.',
    action: 'Xem lịch thi đấu',
    target: 'MatchesTab',
  },
] as const;

export const HomeScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { user } = useAuth();
  const matchesQuery = useMatches();
  const storiesQuery = useStories();
  const newsQuery = useNews();
  const [bannerIndex, setBannerIndex] = useState(0);

  const heroMatch = matchesQuery.data?.[0];
  const banner = BANNERS[bannerIndex];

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
          {storiesQuery.data?.map((story, index) => (
            <TouchableOpacity
              key={story.id}
              style={styles.storyCard}
              onPress={() =>
                navigation.navigate('MomentDetail', {
                  story,
                  stories: storiesQuery.data,
                  initialIndex: index,
                })
              }
            >
              <Image source={{ uri: story.mediaUrl }} style={styles.storyImg} />
              <Text style={styles.storyLabel} numberOfLines={1}>
                {story.title}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        {storiesQuery.isLoading ? <Skeleton count={1} /> : null}
        {storiesQuery.isError ? (
          <EmptyState
            isError
            title="Không thể tải khoảnh khắc"
            description="Kiểm tra kết nối và thử tải lại."
            actionLabel="Thử lại"
            onAction={() => storiesQuery.refetch()}
          />
        ) : null}
        {!storiesQuery.isLoading && !storiesQuery.isError && !storiesQuery.data?.length ? (
          <EmptyState
            title="Chưa có khoảnh khắc mới"
            description="Những hình ảnh và video mới nhất sẽ xuất hiện tại đây."
          />
        ) : null}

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
        ) : (
          <EmptyState
            title="Chưa có trận đấu"
            description="Lịch thi đấu mới sẽ được cập nhật tại đây."
          />
        )}

        <TouchableOpacity
          style={styles.bannerCard}
          activeOpacity={0.9}
          onPress={() => navigation.navigate(banner.target)}
          accessibilityRole="button"
          accessibilityLabel={`${banner.title}. ${banner.action}`}
        >
          <Text style={[TYPOGRAPHY.caption, { color: COLORS.primary }]}>{banner.eyebrow}</Text>
          <Text style={[TYPOGRAPHY.h2, { color: COLORS.textOnDark, marginTop: 4 }]}>
            {banner.title}
          </Text>
          <Text style={[TYPOGRAPHY.body, { color: '#CBD5E1', marginTop: 4 }]}>
            {banner.description}
          </Text>
          <Text style={[TYPOGRAPHY.caption, { color: COLORS.primary, marginTop: 12 }]}>
            {banner.action} →
          </Text>
        </TouchableOpacity>
        <View style={styles.bannerControls}>
          <TouchableOpacity
            accessibilityLabel="Banner trước"
            onPress={() => setBannerIndex((index) => (index + BANNERS.length - 1) % BANNERS.length)}
          >
            <ChevronLeft color={COLORS.secondary} size={20} />
          </TouchableOpacity>
          <Text style={TYPOGRAPHY.caption}>
            {bannerIndex + 1} / {BANNERS.length}
          </Text>
          <TouchableOpacity
            accessibilityLabel="Banner tiếp theo"
            onPress={() => setBannerIndex((index) => (index + 1) % BANNERS.length)}
          >
            <ChevronRight color={COLORS.secondary} size={20} />
          </TouchableOpacity>
        </View>

        {/* News (Section 3.1) */}
        <Text style={[TYPOGRAPHY.h3, styles.sectionTitle]}>Tin tức mới nhất</Text>
        {newsQuery.isLoading ? (
          <Skeleton count={2} />
        ) : newsQuery.isError ? (
          <EmptyState
            isError
            title="Không thể tải tin tức"
            description="Kiểm tra kết nối và thử tải lại."
            actionLabel="Thử lại"
            onAction={() => newsQuery.refetch()}
          />
        ) : newsQuery.data?.length ? (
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
        ) : (
          <EmptyState
            title="Chưa có tin tức mới"
            description="Bài viết mới nhất của CLB sẽ được cập nhật tại đây."
          />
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
  bannerControls: {
    marginTop: -SPACING.sm,
    marginBottom: SPACING.md,
    paddingHorizontal: SPACING.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
