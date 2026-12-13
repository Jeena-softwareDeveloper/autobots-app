import { Database, Plug } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
  SvgUri
} from 'react-native-svg';
import type { IntegrationCategory } from '../../types/integrations.types';

export interface AppBrandLogoProps {
  appKey: string;
  category: IntegrationCategory;
  logoUrl?: string | null;
  isDark: boolean;
  size?: number;
  boxSize?: number;
}

function normalizeAppKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/-/g, '_');
}

function MetaOfficialLogo({ size }: { size: number }): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
      <Defs>
        <LinearGradient id="metaLogoGrad" x1="2" y1="7" x2="26" y2="21" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#0081FB" />
          <Stop offset="55%" stopColor="#0064E0" />
          <Stop offset="100%" stopColor="#0082FB" />
        </LinearGradient>
      </Defs>
      <Path
        d="M14 14C11.75 10.35 9.85 7.2 7.15 7.2C4.25 7.2 2.15 9.95 2.15 14.05C2.15 17.95 4.25 20.8 7.15 20.8C9.8 20.8 11.7 17.7 14 14C16.3 10.3 18.2 7.2 20.85 7.2C23.75 7.2 25.85 9.95 25.85 14.05C25.85 17.95 23.75 20.8 20.85 20.8C18.15 20.8 16.25 17.65 14 14Z"
        stroke="url(#metaLogoGrad)"
        strokeWidth={3.1}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function FacebookOfficialLogo({ size }: { size: number }): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={11.5} fill="#1877F2" />
      <Path
        d="M15.65 15.1L16.18 11.65H12.88V9.41C12.88 8.46 13.34 7.54 14.82 7.54H16.32V4.6C16.32 4.6 14.96 4.37 13.66 4.37C10.94 4.37 9.16 6.02 9.16 9.01V11.65H6.14V15.1H9.16V23.15C9.77 23.25 10.39 23.31 11.02 23.31C11.65 23.31 12.27 23.25 12.88 23.15V15.1H15.65Z"
        fill="#FFFFFF"
      />
    </Svg>
  );
}

function InstagramOfficialLogo({ size }: { size: number }): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Defs>
        <LinearGradient id="igLogoGrad" x1="2" y1="22" x2="22" y2="2" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#FEDA75" />
          <Stop offset="25%" stopColor="#FA7E1E" />
          <Stop offset="55%" stopColor="#D62976" />
          <Stop offset="80%" stopColor="#962FBF" />
          <Stop offset="100%" stopColor="#4F5BD5" />
        </LinearGradient>
      </Defs>
      <Rect x={1.5} y={1.5} width={21} height={21} rx={6} fill="url(#igLogoGrad)" />
      <Rect
        x={5.25}
        y={5.25}
        width={13.5}
        height={13.5}
        rx={4}
        stroke="#FFFFFF"
        strokeWidth={1.8}
      />
      <Circle cx={12} cy={12} r={3.3} stroke="#FFFFFF" strokeWidth={1.8} />
      <Circle cx={16.15} cy={7.85} r={1.1} fill="#FFFFFF" />
    </Svg>
  );
}

function WhatsAppOfficialLogo({ size }: { size: number }): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={11.5} fill="#25D366" />
      <Path
        d="M12.04 5.5C8.45 5.5 5.54 8.41 5.54 12C5.54 13.24 5.89 14.43 6.53 15.46L5.8 18.14L8.55 17.42C9.55 17.99 10.77 18.31 12.04 18.31C15.63 18.31 18.54 15.4 18.54 11.81C18.54 8.41 15.63 5.5 12.04 5.5Z"
        stroke="#FFFFFF"
        strokeWidth={1.65}
        strokeLinejoin="round"
      />
      <Path
        d="M9.6 8.95C9.43 8.58 9.25 8.57 9.09 8.56C8.96 8.55 8.81 8.55 8.66 8.55C8.51 8.55 8.27 8.61 8.07 8.83C7.87 9.05 7.3 9.58 7.3 10.66C7.3 11.74 8.09 12.78 8.2 12.93C8.31 13.08 9.73 15.38 11.98 16.27C13.85 17.01 14.23 16.86 14.63 16.82C15.04 16.78 15.95 16.28 16.13 15.76C16.32 15.24 16.32 14.8 16.26 14.7C16.21 14.61 16.06 14.55 15.83 14.44C15.61 14.33 14.51 13.79 14.31 13.71C14.11 13.64 13.96 13.6 13.81 13.82C13.67 14.05 13.24 14.55 13.11 14.7C12.98 14.85 12.85 14.87 12.63 14.76C12.41 14.65 11.69 14.41 10.84 13.66C10.18 13.07 9.74 12.35 9.61 12.13C9.48 11.91 9.6 11.79 9.71 11.68C9.81 11.58 9.93 11.42 10.04 11.29C10.15 11.16 10.19 11.07 10.26 10.92C10.34 10.77 10.3 10.64 10.25 10.53C10.19 10.42 9.76 9.31 9.6 8.95Z"
        fill="#FFFFFF"
      />
    </Svg>
  );
}

function GmailOfficialLogo({ size }: { size: number }): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M2 6.8V18.5C2 19.33 2.67 20 3.5 20H6.5V11.3L2 7.9V6.8Z"
        fill="#4285F4"
      />
      <Path
        d="M17.5 11.3V20H20.5C21.33 20 22 19.33 22 18.5V6.8V7.9L17.5 11.3Z"
        fill="#34A853"
      />
      <Path
        d="M6.5 11.3L12 15.45L17.5 11.3V5.45L12 9.6L6.5 5.45V11.3Z"
        fill="#EA4335"
      />
      <Path
        d="M17.5 5.45V11.3L22 7.9V5.9C22 4.1 19.95 3.1 18.52 4.18L17.5 5.45Z"
        fill="#FBBC05"
      />
      <Path
        d="M2 5.9V7.9L6.5 11.3V5.45L5.48 4.18C4.05 3.1 2 4.1 2 5.9Z"
        fill="#C5221F"
      />
    </Svg>
  );
}

function GoogleSheetsOfficialLogo({ size }: { size: number }): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5.5 2H14L19.5 7.5V20.5C19.5 21.33 18.83 22 18 22H5.5C4.67 22 4 21.33 4 20.5V3.5C4 2.67 4.67 2 5.5 2Z"
        fill="#0F9D58"
      />
      <Path d="M14 2V7.5H19.5L14 2Z" fill="#87CEAC" />
      <Rect
        x={7.25}
        y={10.5}
        width={9}
        height={8}
        rx={0.8}
        stroke="#FFFFFF"
        strokeWidth={1.4}
      />
      <Path
        d="M7.25 13.25H16.25M7.25 15.85H16.25M11.75 10.5V18.5"
        stroke="#FFFFFF"
        strokeWidth={1.3}
      />
    </Svg>
  );
}

function GoogleDriveOfficialLogo({ size }: { size: number }): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M9.4 3.5H14.6L21.3 15.1H16.1L9.4 3.5Z" fill="#FBBC05" />
      <Path d="M5.3 19.6L2.7 15.1L9.4 3.5L12 8L5.3 19.6Z" fill="#0F9D58" />
      <Path d="M7.9 15.1H21.3L18.7 19.6H5.3L7.9 15.1Z" fill="#4285F4" />
      <Path d="M16.1 15.1L18.7 19.6L21.3 15.1H16.1Z" fill="#1967D2" />
    </Svg>
  );
}

function GoogleWorkspaceOfficialLogo({ size }: { size: number }): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M3.5 12.2L8.2 4H12L7.3 12.2L12 20.4H8.2L3.5 12.2Z" fill="#EA4335" />
      <Path d="M12 4H15.8L20.5 12.2L15.8 20.4H12L16.7 12.2L12 4Z" fill="#4285F4" />
      <Path d="M8.2 20.4L12 14L15.8 20.4H8.2Z" fill="#34A853" />
      <Path d="M8.2 4L12 10L15.8 4H8.2Z" fill="#FBBC05" />
    </Svg>
  );
}

function GoogleCalendarOfficialLogo({ size }: { size: number }): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={3.5} y={4.5} width={17} height={16} rx={2.2} fill="#FFFFFF" stroke="#1A73E8" strokeWidth={1.4} />
      <Path d="M3.5 9H20.5" stroke="#1A73E8" strokeWidth={1.4} />
      <Path d="M8 3.5V6.5M16 3.5V6.5" stroke="#1A73E8" strokeWidth={1.5} strokeLinecap="round" />
      <Rect x={7} y={12} width={3.2} height={3.2} rx={0.5} fill="#EA4335" />
      <Rect x={10.9} y={12} width={3.2} height={3.2} rx={0.5} fill="#FBBC05" />
      <Rect x={14.8} y={12} width={3.2} height={3.2} rx={0.5} fill="#34A853" />
    </Svg>
  );
}

function ShopifyOfficialLogo({ size }: { size: number }): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9.1 6.4V5.3C9.1 3.7 10.4 2.4 12 2.4C13.6 2.4 14.9 3.7 14.9 5.3V6.4"
        stroke="#5E8E3E"
        strokeWidth={1.7}
        strokeLinecap="round"
      />
      <Path
        d="M5.1 6.4L3.8 19.6C3.72 20.43 4.37 21.15 5.2 21.15H16.4V6.4H5.1Z"
        fill="#95BF47"
      />
      <Path
        d="M16.4 6.4V21.15H18.8C19.63 21.15 20.28 20.43 20.2 19.6L18.9 6.4H16.4Z"
        fill="#5E8E3E"
      />
      <Path
        d="M13.65 11.05C13.2 10.72 12.65 10.55 12.02 10.55C10.95 10.55 10.22 11.15 10.22 12.02C10.22 12.95 10.95 13.38 11.92 13.72C12.65 13.98 13.02 14.22 13.02 14.72C13.02 15.26 12.56 15.62 11.84 15.62C11.15 15.62 10.52 15.32 10.02 14.88L9.35 16.05C9.98 16.6 10.85 16.92 11.78 16.92C13.42 16.92 14.48 16.02 14.48 14.62C14.48 13.52 13.72 12.95 12.58 12.54C11.88 12.29 11.64 12.1 11.64 11.76C11.64 11.44 11.95 11.2 12.42 11.2C12.88 11.2 13.3 11.36 13.62 11.62L14.2 10.58C14.02 10.42 13.85 10.2 13.65 11.05Z"
        fill="#FFFFFF"
      />
    </Svg>
  );
}

function HubSpotOfficialLogo({ size }: { size: number }): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={13} r={4.2} stroke="#FF7A59" strokeWidth={2.4} />
      <Path
        d="M12 8.8V5.6M8.7 15.5L6.1 17.5M15.4 14.7L18.3 16.4"
        stroke="#FF7A59"
        strokeWidth={2.2}
        strokeLinecap="round"
      />
      <Circle cx={12} cy={4.3} r={2} fill="#FF7A59" />
      <Circle cx={5.1} cy={18.2} r={2.2} fill="#FF7A59" />
      <Circle cx={19.4} cy={17} r={1.8} fill="#FF7A59" />
    </Svg>
  );
}

function SlackOfficialLogo({ size }: { size: number }): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6.2 14.2C6.2 15.2 5.4 16 4.4 16C3.4 16 2.6 15.2 2.6 14.2C2.6 13.2 3.4 12.4 4.4 12.4H6.2V14.2ZM7.1 14.2C7.1 13.2 7.9 12.4 8.9 12.4C9.9 12.4 10.7 13.2 10.7 14.2V19.6C10.7 20.6 9.9 21.4 8.9 21.4C7.9 21.4 7.1 20.6 7.1 19.6V14.2Z"
        fill="#E01E5A"
      />
      <Path
        d="M8.9 6.2C7.9 6.2 7.1 5.4 7.1 4.4C7.1 3.4 7.9 2.6 8.9 2.6C9.9 2.6 10.7 3.4 10.7 4.4V6.2H8.9ZM8.9 7.1C9.9 7.1 10.7 7.9 10.7 8.9C10.7 9.9 9.9 10.7 8.9 10.7H3.5C2.5 10.7 1.7 9.9 1.7 8.9C1.7 7.9 2.5 7.1 3.5 7.1H8.9Z"
        fill="#36C5F0"
      />
      <Path
        d="M17.8 8.9C17.8 7.9 18.6 7.1 19.6 7.1C20.6 7.1 21.4 7.9 21.4 8.9C21.4 9.9 20.6 10.7 19.6 10.7H17.8V8.9ZM16.9 8.9C16.9 9.9 16.1 10.7 15.1 10.7C14.1 10.7 13.3 9.9 13.3 8.9V3.5C13.3 2.5 14.1 1.7 15.1 1.7C16.1 1.7 16.9 2.5 16.9 3.5V8.9Z"
        fill="#2EB67D"
      />
      <Path
        d="M15.1 17.8C16.1 17.8 16.9 18.6 16.9 19.6C16.9 20.6 16.1 21.4 15.1 21.4C14.1 21.4 13.3 20.6 13.3 19.6V17.8H15.1ZM15.1 16.9C14.1 16.9 13.3 16.1 13.3 15.1C13.3 14.1 14.1 13.3 15.1 13.3H20.5C21.5 13.3 22.3 14.1 22.3 15.1C22.3 16.1 21.5 16.9 20.5 16.9H15.1Z"
        fill="#ECB22E"
      />
    </Svg>
  );
}

function TelegramOfficialLogo({ size }: { size: number }): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={11.5} fill="#26A5E4" />
      <Path
        d="M17.3 7.3L15.1 17.5C14.95 18.18 14.52 18.35 13.93 18.03L10.7 15.65L9.14 17.15C8.97 17.32 8.82 17.46 8.49 17.46L8.72 14.17L14.71 8.76C14.97 8.53 14.65 8.4 14.31 8.63L6.91 13.29L3.72 12.29C3.03 12.07 3.01 11.6 3.86 11.27L16.33 6.46C16.91 6.25 17.42 6.6 17.3 7.3Z"
        fill="#FFFFFF"
      />
    </Svg>
  );
}

function renderBuiltInBrandLogo(canonicalKey: string, size: number): React.ReactNode | null {
  switch (canonicalKey) {
    case 'meta_ads':
    case 'meta':
      return <MetaOfficialLogo size={size} />;
    case 'facebook_pages':
    case 'facebook_leads':
    case 'facebook':
      return <FacebookOfficialLogo size={size} />;
    case 'instagram_business':
    case 'instagram':
      return <InstagramOfficialLogo size={size} />;
    case 'whatsapp':
    case 'whatsapp_cloud':
      return <WhatsAppOfficialLogo size={size} />;
    case 'google':
    case 'google_workspace':
      return <GoogleWorkspaceOfficialLogo size={size} />;
    case 'gmail':
      return <GmailOfficialLogo size={size} />;
    case 'google_sheets':
      return <GoogleSheetsOfficialLogo size={size} />;
    case 'google_calendar':
      return <GoogleCalendarOfficialLogo size={size} />;
    case 'google_drive':
      return <GoogleDriveOfficialLogo size={size} />;
    case 'shopify':
      return <ShopifyOfficialLogo size={size} />;
    case 'hubspot':
      return <HubSpotOfficialLogo size={size} />;
    case 'slack':
      return <SlackOfficialLogo size={size} />;
    case 'telegram_bot':
    case 'telegram':
      return <TelegramOfficialLogo size={size} />;
    default:
      return null;
  }
}

export function AppBrandLogo({
  appKey,
  category,
  logoUrl,
  isDark,
  size = 26,
  boxSize = 42
}: AppBrandLogoProps): React.JSX.Element {
  const [remoteFailed, setRemoteFailed] = useState(false);

  useEffect(() => {
    setRemoteFailed(false);
  }, [logoUrl, appKey]);

  const canonical = normalizeAppKey(appKey);
  const builtIn = renderBuiltInBrandLogo(canonical, size);

  const containerStyle = [
    styles.box,
    {
      width: boxSize,
      height: boxSize,
      borderRadius: Math.round(boxSize * 0.28),
      backgroundColor: isDark ? '#18181B' : '#F8FAFC',
      borderColor: isDark ? '#27272A' : '#E2E8F0'
    }
  ];

  if (builtIn) {
    return <View style={containerStyle}>{builtIn}</View>;
  }

  const trimmedUrl = logoUrl?.trim();
  if (trimmedUrl && !remoteFailed) {
    const isSvg = /\.svg(\?.*)?$/i.test(trimmedUrl);
    if (isSvg) {
      return (
        <View style={containerStyle}>
          <SvgUri
            uri={trimmedUrl}
            width={size}
            height={size}
            onError={() => setRemoteFailed(true)}
          />
        </View>
      );
    }

    return (
      <View style={containerStyle}>
        <Image
          source={{ uri: trimmedUrl }}
          style={{ width: size, height: size, borderRadius: 6 }}
          resizeMode="contain"
          onError={() => setRemoteFailed(true)}
        />
      </View>
    );
  }

  const fallbackIcon =
    category === 'COMMERCE' || category === 'CRM' ? (
      <Database size={20} strokeWidth={2} color="#0052CC" />
    ) : (
      <Plug size={20} strokeWidth={2} color="#0052CC" />
    );

  return <View style={containerStyle}>{fallbackIcon}</View>;
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    overflow: 'hidden'
  }
});
