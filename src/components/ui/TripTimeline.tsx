import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, spacing } from '../../theme/tokens';
import type { MilestoneStatus, TripMilestone } from '../../types/himpil';

export interface TripTimelineProps {
  milestones: TripMilestone[];
}

function getMarkerColor(status: MilestoneStatus): string {
  switch (status) {
    case 'completed':
      return colors.green;
    case 'in_progress':
      return colors.amber;
    case 'upcoming':
      return colors.coralMuted;
  }
}

/**
 * Modeled after Inspo #2's "Progress" vertical timeline:
 * Colored D-shaped semicircle markers linked by a delicate vertical dotted rail,
 * bold title + muted subtitle on the left, crisp right-aligned ETA/timestamp.
 */
export function TripTimeline({ milestones }: TripTimelineProps) {
  return (
    <View style={styles.container}>
      {milestones.map((item, idx) => {
        const isLast = idx === milestones.length - 1;
        const markerColor = getMarkerColor(item.status);
        const isDimmed = item.status === 'upcoming';

        return (
          <View key={item.id} style={styles.row}>
            <View style={styles.railCol}>
              <View style={[styles.semiCircle, { backgroundColor: markerColor }]} />
              {!isLast ? <View style={styles.dottedLine} /> : null}
            </View>

            <View style={[styles.contentCol, !isLast && styles.contentSpacing]}>
              <View style={styles.textGroup}>
                <Text
                  style={[styles.title, isDimmed && styles.titleDimmed]}
                  numberOfLines={1}
                >
                  {item.title}
                </Text>
                <Text style={styles.subtitle} numberOfLines={1}>
                  {item.subtitle}
                </Text>
              </View>

              <Text style={styles.trailing}>{item.trailingText}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.xxs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  railCol: {
    width: 28,
    alignItems: 'flex-start',
    paddingTop: 2,
  },
  semiCircle: {
    width: 14,
    height: 22,
    borderTopRightRadius: 11,
    borderBottomRightRadius: 11,
    borderTopLeftRadius: 3,
    borderBottomLeftRadius: 3,
  },
  dottedLine: {
    width: 1.5,
    flex: 1,
    minHeight: 26,
    marginLeft: 6,
    marginVertical: 4,
    borderLeftWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.borderHairline,
  },
  contentCol: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  contentSpacing: {
    paddingBottom: spacing.lg,
  },
  textGroup: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    lineHeight: 20,
    color: colors.inkPrimary,
  },
  titleDimmed: {
    color: colors.inkSecondary,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 16,
    color: colors.inkMuted,
  },
  trailing: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.inkSecondary,
    paddingTop: 2,
  },
});
