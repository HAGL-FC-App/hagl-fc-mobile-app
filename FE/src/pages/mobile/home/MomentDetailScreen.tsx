import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AlertCircle, ChevronLeft, ChevronRight, Pause, Play, RotateCw } from 'lucide-react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { StoryItem } from '../../../types/models';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';
import { formatDateTime } from '../../../utils/formatDate';

const StoryMedia: React.FC<{ story: StoryItem }> = ({ story }) => {
  const [imageFailed, setImageFailed] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const player = useVideoPlayer(story.mediaType === 'VIDEO' ? story.mediaUrl : null, (instance) => {
    instance.loop = true;
  });

  useEffect(() => {
    if (story.mediaType !== 'VIDEO') return;
    const statusSubscription = player.addListener('statusChange', ({ status }) => {
      setVideoFailed(status === 'error');
    });
    const playbackSubscription = player.addListener('playingChange', ({ isPlaying: playing }) => {
      setIsPlaying(playing);
    });
    return () => {
      statusSubscription.remove();
      playbackSubscription.remove();
    };
  }, [player, story.mediaType]);

  if (story.mediaType === 'VIDEO') {
    if (videoFailed) {
      return (
        <View style={[styles.media, styles.mediaError]}>
          <AlertCircle color={COLORS.danger} size={28} />
          <Text style={styles.mediaErrorText}>Không thể tải video này.</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => {
              setVideoFailed(false);
              player.replace(story.mediaUrl);
            }}
          >
            <RotateCw color={COLORS.secondary} size={16} />
            <Text style={styles.retryText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.media}>
        <VideoView
          player={player}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          nativeControls
        />
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? 'Tạm dừng video' : 'Phát video'}
          style={styles.playButton}
          onPress={() => (isPlaying ? player.pause() : player.play())}
        >
          {isPlaying ? <Pause color="#FFFFFF" size={24} /> : <Play color="#FFFFFF" size={24} />}
        </TouchableOpacity>
      </View>
    );
  }

  return imageFailed ? (
    <View style={[styles.media, styles.mediaError]}>
      <AlertCircle color={COLORS.danger} size={28} />
      <Text style={styles.mediaErrorText}>Không thể tải hình ảnh này.</Text>
      <TouchableOpacity style={styles.retryButton} onPress={() => setImageFailed(false)}>
        <RotateCw color={COLORS.secondary} size={16} />
        <Text style={styles.retryText}>Thử lại</Text>
      </TouchableOpacity>
    </View>
  ) : (
    <Image
      source={{ uri: story.mediaUrl }}
      style={styles.media}
      onError={() => setImageFailed(true)}
    />
  );
};

export const MomentDetailScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
  const stories: StoryItem[] = route.params.stories ?? [route.params.story];
  const [index, setIndex] = useState<number>(route.params.initialIndex ?? 0);
  const story = stories[index] ?? route.params.story;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dx) > 40 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dx < -50 && index < stories.length - 1) setIndex(index + 1);
          if (gesture.dx > 50 && index > 0) setIndex(index - 1);
        },
      }),
    [index, stories.length]
  );

  return (
    <MobileStackLayout title="Khoảnh Khắc Pleiku" onBack={() => navigation.goBack()}>
      <ScrollView contentContainerStyle={styles.container}>
        <View {...panResponder.panHandlers}>
          <StoryMedia key={story.id} story={story} />
        </View>
        <View style={styles.pager}>
          <TouchableOpacity
            accessibilityLabel="Khoảnh khắc trước"
            disabled={index === 0}
            onPress={() => setIndex((current) => Math.max(0, current - 1))}
            style={styles.pagerButton}
          >
            <ChevronLeft color={index === 0 ? COLORS.border : COLORS.secondary} size={22} />
            <Text style={[TYPOGRAPHY.caption, index === 0 && styles.disabledText]}>Trước</Text>
          </TouchableOpacity>
          <Text style={TYPOGRAPHY.caption}>
            {index + 1} / {stories.length}
          </Text>
          <TouchableOpacity
            accessibilityLabel="Khoảnh khắc tiếp theo"
            disabled={index === stories.length - 1}
            onPress={() => setIndex((current) => Math.min(stories.length - 1, current + 1))}
            style={styles.pagerButton}
          >
            <Text
              style={[
                TYPOGRAPHY.caption,
                index === stories.length - 1 && styles.disabledText,
              ]}
            >
              Tiếp
            </Text>
            <ChevronRight
              color={index === stories.length - 1 ? COLORS.border : COLORS.secondary}
              size={22}
            />
          </TouchableOpacity>
        </View>
        <Text style={[TYPOGRAPHY.h2, { marginTop: SPACING.md }]}>{story.title}</Text>
        <Text style={[TYPOGRAPHY.caption, { marginTop: 4 }]}>
          {formatDateTime(story.publishedAt)}
        </Text>
        <Text style={[TYPOGRAPHY.body, { marginTop: SPACING.md }]}>{story.description}</Text>
      </ScrollView>
    </MobileStackLayout>
  );
};

const styles = StyleSheet.create({
  container: { padding: SPACING.md },
  media: {
    width: '100%',
    height: 420,
    borderRadius: RADIUS.card,
    overflow: 'hidden',
    backgroundColor: COLORS.secondary,
  },
  mediaError: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  mediaErrorText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: SPACING.md,
    padding: SPACING.sm,
  },
  retryText: { ...TYPOGRAPHY.caption, color: COLORS.secondary },
  playButton: {
    position: 'absolute',
    alignSelf: 'center',
    top: '44%',
    backgroundColor: 'rgba(15, 37, 87, 0.8)',
    borderRadius: 28,
    padding: 14,
  },
  pager: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  pagerButton: { flexDirection: 'row', alignItems: 'center', gap: 2, padding: 4 },
  disabledText: { color: COLORS.textSecondary },
});
