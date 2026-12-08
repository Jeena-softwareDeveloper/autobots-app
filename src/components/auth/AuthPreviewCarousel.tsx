import React, { type ComponentRef, useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { useAppTheme } from '../../theme/useAppTheme';
import { AuthHubIllustration } from './AuthHubIllustration';

const SLIDE_WIDTH = Dimensions.get('window').width - 36;
const AUTO_SCROLL_INTERVAL_MS = 4000;

const TEXT_SLIDES = [
  {
    title: 'All Your Business\nin One AI Hub',
    subtitle: 'Connect WhatsApp, Meta Ads & Direct UPI to\nautomate leads and sales.'
  },
  {
    title: 'Create Bills &\nReceipts by Voice',
    subtitle: 'Speak in Tamil or English and send GST-ready\nPDF bills instantly.'
  },
  {
    title: 'Auto Follow-Ups &\nFaster Payments',
    subtitle: 'Send zero-fee Direct UPI reminders and reply to\ncustomers 24/7.'
  }
] as const;

export function AuthPreviewCarousel(): React.JSX.Element {
  const { isDark, colors } = useAppTheme();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const activeIndexRef = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      const next = (activeIndexRef.current + 1) % TEXT_SLIDES.length;
      activeIndexRef.current = next;
      setActiveIndex(next);
      scrollRef.current?.scrollTo({ x: next * SLIDE_WIDTH, animated: true });
    }, AUTO_SCROLL_INTERVAL_MS);

    return () => clearInterval(timer);
  }, []);

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>): void => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / SLIDE_WIDTH);
    if (index >= 0 && index < TEXT_SLIDES.length) {
      activeIndexRef.current = index;
      setActiveIndex(index);
    }
  };

  return (
    <View style={styles.wrapper}>
      <AuthHubIllustration />

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScrollEnd}
        style={styles.textPager}
        contentContainerStyle={styles.textPagerContent}
      >
        {TEXT_SLIDES.map((slide) => (
          <View key={slide.title} style={styles.slideItem}>
            <Text
              style={[
                styles.title,
                { color: isDark ? colors.textPrimary : '#0F172A' }
              ]}
            >
              {slide.title}
            </Text>
            <Text
              style={[
                styles.subtitle,
                { color: isDark ? colors.textSecondary : '#64748B' }
              ]}
            >
              {slide.subtitle}
            </Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.dotsRow}>
        {TEXT_SLIDES.map((slide, index) => {
          const isActive = activeIndex === index;
          return (
            <View
              key={slide.title}
              style={[
                styles.dotBase,
                isActive
                  ? styles.dotActive
                  : [
                      styles.dotInactive,
                      { backgroundColor: isDark ? colors.border : '#CBD5E1' }
                    ]
              ]}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: SLIDE_WIDTH,
    alignItems: 'center',
    flexGrow: 0
  },
  textPager: {
    width: SLIDE_WIDTH,
    marginTop: 18,
    flexGrow: 0
  },
  textPagerContent: {
    alignItems: 'flex-start'
  },
  slideItem: {
    width: SLIDE_WIDTH,
    alignItems: 'center',
    paddingHorizontal: 10
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 30,
    textAlign: 'center'
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 8
  },
  dotsRow: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6
  },
  dotBase: {
    height: 6,
    borderRadius: 999
  },
  dotActive: {
    width: 22,
    backgroundColor: '#0052CC'
  },
  dotInactive: {
    width: 6
  }
});
