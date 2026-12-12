import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Compass } from 'lucide-react-native';
import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { SafeBottomContainer } from '../../components/layout/SafeBottomContainer';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { leadService } from '../../services/leadService';
import { useAssistantName } from '../../store/assistantNameStore';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { discoverLeadsSchema } from '../../validations/lead.validation';

type Props = NativeStackScreenProps<AppStackParamList, 'LeadDiscovery'>;

const PRESET_CATEGORIES = [
  'Hardware Shops',
  'Textiles Wholesale',
  'Electrical Dealers',
  'Medical Clinics',
  'Restaurants'
];

const LIMIT_OPTIONS = [10, 25, 50] as const;

export function LeadDiscoveryScreen({ navigation }: Props): React.JSX.Element {
  const queryClient = useQueryClient();
  const assistantName = useAssistantName();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);

  const [category, setCategory] = useState('');
  const [city, setCity] = useState('');
  const [limit, setLimit] = useState<number>(25);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const discoverMutation = useMutation({
    mutationFn: leadService.discoverLeads,
    onSuccess: (res) => {
      successPulse();
      void queryClient.invalidateQueries({ queryKey: ['leads', activeTenantId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary', activeTenantId] });
      void queryClient.invalidateQueries({ queryKey: ['activities-live', activeTenantId] });
      const msg =
        res.outreachQueuedCount > 0
          ? `Saved ${res.savedCount} lead(s) · ${assistantName} queued WhatsApp outreach for ${res.outreachQueuedCount}`
          : res.savedCount > 0
            ? `Saved ${res.savedCount} new lead(s) from Google Maps`
            : res.discoveredCount > 0
              ? `Found ${res.discoveredCount} leads (all already saved)`
              : 'No new phone-verified leads found for this search';
      showToast({
        type: res.savedCount > 0 ? 'success' : 'info',
        message: msg
      });
      navigation.goBack();
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const handleDiscover = (): void => {
    const parsed = discoverLeadsSchema.safeParse({ category, city, limit });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        nextErrors[String(issue.path[0] ?? 'form')] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    discoverMutation.mutate(parsed.data);
  };

  return (
    <ScreenWrapper
      edges={['top', 'bottom']}
      scrollable
      keyboardAvoiding
      header={
        <AppHeader
          variant="contextual"
          title="Discover Local Leads"
          subtitle="Powered by Bot 1 Lead Hunter"
          onBack={() => navigation.goBack()}
        />
      }
      bottomBar={
        <SafeBottomContainer>
          <Button
            label="Find Leads Now"
            size="lg"
            fullWidth
            loading={discoverMutation.isPending}
            leftIcon={<Compass size={18} color="#FFFFFF" />}
            onPress={handleDiscover}
          />
        </SafeBottomContainer>
      }
      contentClassName="gap-4"
    >
      <Card className="gap-4">
        <Input
          label="Target Business Category"
          value={category}
          onChangeText={setCategory}
          placeholder="e.g. Textile Wholesalers"
          error={errors['category']}
        />

        <View>
          <Text className="mb-2 font-sans-medium text-xs text-secondary">
            Quick Presets
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {PRESET_CATEGORIES.map((preset) => (
              <TouchableOpacity
                key={preset}
                onPress={() => {
                  lightTap();
                  setCategory(preset);
                }}
                className="min-h-[38px] justify-center rounded-full border border-border bg-canvas px-3"
                accessibilityRole="button"
              >
                <Text className="font-sans-medium text-xs text-ink">{preset}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <Input
          label="City / District"
          value={city}
          onChangeText={setCity}
          placeholder="e.g. Coimbatore"
          error={errors['city']}
        />

        <View>
          <Text className="mb-2 font-sans-medium text-sm text-ink">
            Maximum Leads to Fetch
          </Text>
          <View className="flex-row gap-2.5">
            {LIMIT_OPTIONS.map((opt) => {
              const selected = limit === opt;
              return (
                <TouchableOpacity
                  key={opt}
                  onPress={() => {
                    lightTap();
                    setLimit(opt);
                  }}
                  className={`min-h-[48px] flex-1 items-center justify-center rounded-xl border ${
                    selected
                      ? 'border-primary bg-primary'
                      : 'border-border bg-canvas'
                  }`}
                  accessibilityRole="button"
                >
                  <Text
                    className={`font-sans-semibold text-sm ${
                      selected ? 'text-white' : 'text-ink'
                    }`}
                  >
                    {opt}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </Card>
    </ScreenWrapper>
  );
}
