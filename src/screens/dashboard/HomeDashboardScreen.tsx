import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import React, { type ComponentRef, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmailVerifyBanner } from '../../components/auth/EmailVerifyBanner';
import { ChatComposerBar } from '../../components/chat/ChatComposerBar';
import { JeenuChatHeader } from '../../components/chat/JeenuChatHeader';
import {
  QuickMenuTagsBar,
  type QuickMenuTagKey
} from '../../components/chat/QuickMenuTagsBar';
import {
  SkillActionCard,
  type SkillCardData,
  type SkillKey
} from '../../components/chat/SkillActionCard';
import { JeenuAvatar } from '../../components/ui/JeenuAvatar';
import { WorkspaceSwitcherSheet } from '../../components/settings/WorkspaceSwitcherSheet';
import type { RecordedAudioResult } from '../../native/audioRecorder';
import type {
  AppStackParamList,
  MainTabParamList
} from '../../navigation/navigationTypes';
import { billingService } from '../../services/billingService';
import { leadService } from '../../services/leadService';
import { recoveryService } from '../../services/recoveryService';
import { tenantService } from '../../services/tenantService';
import { useAuthStore } from '../../store/authStore';
import { useSidebarStore } from '../../store/sidebarStore';
import { useTenantStore } from '../../store/tenantStore';
import type { Lead } from '../../types/lead.types';
import { formatPaiseToInr, toBigIntPaise } from '../../utils/currency';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'HomeTab'>,
  NativeStackScreenProps<AppStackParamList>
>;

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  card?: SkillCardData;
}

const QUICK_SKILLS: Array<{
  key: SkillKey;
  label: string;
  prompt: string;
}> = [
  { key: 'dailyBrief', label: 'Daily brief', prompt: 'Give me today’s business brief' },
  { key: 'discoverLeads', label: 'Discover leads', prompt: 'Discover new local leads' },
  { key: 'hotLeads', label: 'Hot leads', prompt: 'Show my hot leads' },
  { key: 'draftInvoice', label: 'Draft voice bill', prompt: 'Draft an invoice from voice or text' },
  { key: 'overdueDues', label: 'Overdue dues', prompt: 'Show overdue payment dues' },
  { key: 'sendUpiLinks', label: 'Send UPI links', prompt: 'Prepare UPI payment links' }
];

function isSameIstDate(isoInput: string): boolean {
  const parsed = new Date(isoInput);
  if (Number.isNaN(parsed.getTime())) {
    return false;
  }
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  return formatter.format(parsed) === formatter.format(new Date());
}

function extractDiscoverParams(text: string): { category: string; city: string } {
  const match = text.match(/(?:find|discover|search|hunt)\s+(.+?)\s+in\s+([a-zA-Z\s]{2,40})/i);
  if (match) {
    return {
      category: (match[1] ?? '').replace(/\bleads\b/i, '').trim(),
      city: (match[2] ?? '').trim()
    };
  }
  return { category: '', city: '' };
}

function resolveSkillFromPrompt(text: string): SkillKey {
  const lower = text.toLowerCase();
  if (/(upi|vasool|payment\s*link|collect\s*due|send\s*link)/i.test(lower)) {
    return 'sendUpiLinks';
  }
  if (/(overdue|unpaid|pending\s*due|dues|reminder)/i.test(lower)) {
    return 'overdueDues';
  }
  if (/(discover|find\s+.*leads|hunt\s+leads|search\s+leads|local\s+leads)/i.test(lower)) {
    return 'discoverLeads';
  }
  if (/(hot\s*lead|leads|prospect)/i.test(lower)) {
    return 'hotLeads';
  }
  if (/(brief|summary|today|report|status|pipeline|chats|how\s+is\s+business)/i.test(lower)) {
    return 'dailyBrief';
  }
  if (/(bill|invoice|gst|qty|quantity|bags|pcs|pieces|₹|rs\.?|rupees|\d+)/i.test(lower)) {
    return 'draftInvoice';
  }
  return 'dailyBrief';
}

export function HomeDashboardScreen({ navigation }: Props): React.JSX.Element {
  const queryClient = useQueryClient();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const profile = useAuthStore((s) => s.profile);
  const openSidebar = useSidebarStore((s) => s.openSidebar);
  const insets = useSafeAreaInsets();

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);

  const oauthQuery = useQuery({
    queryKey: ['oauth-connections', activeTenantId],
    queryFn: () => tenantService.getOAuthConnections(),
    enabled: Boolean(activeTenantId),
    staleTime: 15000
  });

  const leadsQuery = useQuery({
    queryKey: ['home-leads-snapshot', activeTenantId],
    queryFn: () => leadService.listLeads({ limit: 30 }),
    enabled: Boolean(activeTenantId),
    staleTime: 15000
  });

  const invoicesQuery = useQuery({
    queryKey: ['home-invoices-snapshot', activeTenantId],
    queryFn: () => billingService.listInvoices({ limit: 30 }),
    enabled: Boolean(activeTenantId),
    staleTime: 15000
  });

  const recoverySummaryQuery = useQuery({
    queryKey: ['recovery-summary', activeTenantId],
    queryFn: () => recoveryService.getSummary(),
    enabled: Boolean(activeTenantId),
    staleTime: 15000
  });

  const upiQuery = useQuery({
    queryKey: ['upi-config', activeTenantId],
    queryFn: () => tenantService.getUpiConfig(),
    enabled: Boolean(activeTenantId),
    staleTime: 30000
  });

  const connectedProviders = useMemo(
    () =>
      new Set(
        (oauthQuery.data ?? [])
          .filter((conn) => conn.status === 'CONNECTED')
          .map((conn) => conn.provider)
      ),
    [oauthQuery.data]
  );

  const metaConnected = connectedProviders.has('META_ADS');
  const whatsappConnected = connectedProviders.has('WHATSAPP_CLOUD');
  const upiConnected = Boolean(upiQuery.data?.isConfigured);
  const connectedAppsCount =
    Number(metaConnected) + Number(whatsappConnected) + Number(upiConnected);

  const leads = leadsQuery.data?.items ?? [];
  const invoices = invoicesQuery.data?.items ?? [];

  const leadsTodayCount = useMemo(
    () => leads.filter((lead) => isSameIstDate(lead.createdAt)).length,
    [leads]
  );

  const billedTodayPaise = useMemo(() => {
    let total = 0n;
    for (const inv of invoices) {
      if (isSameIstDate(inv.createdAt)) {
        total += toBigIntPaise(inv.totalPaise);
      }
    }
    return total.toString();
  }, [invoices]);

  const invalidateDashboard = (): void => {
    void Promise.all([
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary', activeTenantId] }),
      queryClient.invalidateQueries({ queryKey: ['home-leads-snapshot', activeTenantId] }),
      queryClient.invalidateQueries({ queryKey: ['home-invoices-snapshot', activeTenantId] }),
      queryClient.invalidateQueries({ queryKey: ['recovery-summary', activeTenantId] }),
      queryClient.invalidateQueries({ queryKey: ['leads', activeTenantId] }),
      queryClient.invalidateQueries({ queryKey: ['invoices', activeTenantId] }),
      queryClient.invalidateQueries({ queryKey: ['recovery-dues', activeTenantId] })
    ]);
  };

  const scrollToEnd = (): void => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 80);
  };

  const appendMessages = (...next: ChatMessage[]): void => {
    setMessages((prev) => [...prev, ...next]);
    scrollToEnd();
  };

  const runSkill = async (
    skill: SkillKey,
    userPromptText: string,
    rawPrompt?: string
  ): Promise<void> => {
    if (busy) {
      return;
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}-${Math.random()}`,
      role: 'user',
      text: userPromptText
    };
    appendMessages(userMsg);
    setBusy(true);

    try {
      if (skill === 'dailyBrief') {
        const [summary, recSummary, oauthConns] = await Promise.all([
          tenantService.getDashboardSummary(),
          recoveryService.getSummary(),
          tenantService.getOAuthConnections()
        ]);
        const activeSet = new Set(
          oauthConns.filter((c) => c.status === 'CONNECTED').map((c) => c.provider)
        );
        const briefMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: `Here is your live business brief: ${leadsTodayCount} leads today, ${formatPaiseToInr(recSummary.collectedTodayPaise)} collected today, and ${formatPaiseToInr(recSummary.overdueTotalPaise)} overdue across ${recSummary.overdueCount} invoices.`,
          card: {
            skill: 'dailyBrief',
            summary,
            leadsTodayCount,
            billedTodayPaise,
            overdueTotalPaise: recSummary.overdueTotalPaise,
            overdueCount: recSummary.overdueCount,
            collectedTodayPaise: recSummary.collectedTodayPaise,
            metaConnected: activeSet.has('META_ADS'),
            whatsappConnected: activeSet.has('WHATSAPP_CLOUD'),
            upiConnected: Boolean(upiQuery.data?.isConfigured)
          }
        };
        appendMessages(briefMsg);
        return;
      }

      if (skill === 'discoverLeads') {
        const extracted = extractDiscoverParams(rawPrompt ?? '');
        let queued = false;
        if (extracted.category.length >= 2 && extracted.city.length >= 2) {
          await leadService.discoverLeads({
            category: extracted.category,
            city: extracted.city,
            limit: 25
          });
          queued = true;
          invalidateDashboard();
        }
        appendMessages({
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: queued
            ? `Lead discovery started for ${extracted.category} in ${extracted.city}.`
            : 'Choose a category and city below to start finding local leads.',
          card: {
            skill: 'discoverLeads',
            initialCategory: extracted.category,
            initialCity: extracted.city,
            alreadyQueued: queued
          }
        });
        return;
      }

      if (skill === 'hotLeads') {
        const hotPage = await leadService.listLeads({ status: 'HOT', limit: 6 });
        let items = hotPage.items;
        let label = 'Hot Leads';
        if (items.length === 0) {
          const recentPage = await leadService.listLeads({ limit: 5 });
          items = recentPage.items;
          label = 'Recent Leads';
        }
        appendMessages({
          id: `a-${Date.now()}`,
          role: 'assistant',
          text:
            items.length > 0
              ? `Found ${items.length} ${label.toLowerCase()} in your pipeline.`
              : 'No leads found yet in this workspace.',
          card: {
            skill: 'hotLeads',
            leads: items,
            filterLabel: label
          }
        });
        return;
      }

      if (skill === 'draftInvoice') {
        if (!rawPrompt) {
          appendMessages({
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: 'Tap the microphone button below to speak a bill, or type items directly (for example: customer name, items, quantity, and price in ₹).'
          });
          return;
        }
        const draft = await billingService.parseVoiceText(rawPrompt);
        appendMessages({
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: `Prepared an invoice draft totaling ${formatPaiseToInr(draft.totalPaise)}. Confirm below to save or send via WhatsApp.`,
          card: {
            skill: 'draftInvoice',
            draft
          }
        });
        return;
      }

      if (skill === 'overdueDues') {
        const [duesPage, recSummary] = await Promise.all([
          recoveryService.listDues({ bucket: 'overdue', limit: 5 }),
          recoveryService.getSummary()
        ]);
        appendMessages({
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: `You have ${recSummary.overdueCount} overdue invoices totaling ${formatPaiseToInr(recSummary.overdueTotalPaise)}.`,
          card: {
            skill: 'overdueDues',
            dues: duesPage.items,
            overdueTotalPaise: recSummary.overdueTotalPaise,
            overdueCount: recSummary.overdueCount
          }
        });
        return;
      }

      // sendUpiLinks
      const unpaidPage = await recoveryService.listDues({ bucket: 'all', limit: 5 });
      const pendingItems = unpaidPage.items.filter(
        (d) => d.status !== 'PAID' && d.status !== 'CANCELLED'
      );
      appendMessages({
        id: `a-${Date.now()}`,
        role: 'assistant',
        text:
          pendingItems.length > 0
            ? `Found ${pendingItems.length} unpaid invoices ready for UPI payment links.`
            : 'All invoices are currently paid.',
        card: {
          skill: 'sendUpiLinks',
          dues: pendingItems
        }
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Something went wrong';
      appendMessages({
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: msg
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSendText = (text: string): void => {
    const skill = resolveSkillFromPrompt(text);
    void runSkill(skill, text, text);
  };

  const handleVoiceAudioReady = async (audio: RecordedAudioResult): Promise<void> => {
    if (busy) {
      return;
    }
    const placeholderId = `u-${Date.now()}`;
    appendMessages({
      id: placeholderId,
      role: 'user',
      text: 'Voice message (transcribing...)'
    });
    setBusy(true);

    try {
      const draft = await billingService.parseVoiceAudio(audio.uri, audio.mimeType);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === placeholderId
            ? { ...m, text: draft.rawVoiceTranscript || 'Voice bill command' }
            : m
        )
      );
      appendMessages({
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: `Drafted invoice for ${formatPaiseToInr(draft.totalPaise)} from your voice note.`,
        card: {
          skill: 'draftInvoice',
          draft
        }
      });
    } catch (error) {
      appendMessages({
        id: `a-${Date.now()}`,
        role: 'assistant',
        text:
          error instanceof Error
            ? error.message
            : 'Could not parse voice audio. Try typing or speaking clearly.'
      });
    } finally {
      setBusy(false);
    }
  };

  const handleOpenChatFromLead = (lead: Lead): void => {
    if (!lead.conversation?.id) {
      navigation.navigate('LeadDetail', { leadId: lead.id });
      return;
    }
    navigation.navigate('ChatDetail', {
      conversationId: lead.conversation.id,
      contactName: lead.contactName,
      contactPhone: lead.contactPhone,
      leadStatus: lead.status
    });
  };

  const handleSelectQuickTag = (tag: QuickMenuTagKey): void => {
    switch (tag) {
      case 'bill':
        void runSkill('draftInvoice', 'Draft an invoice');
        break;
      case 'dues':
        void runSkill('overdueDues', 'Show overdue dues');
        break;
      case 'chats':
        navigation.navigate('MainTabs', { screen: 'InboxTab' });
        break;
      case 'leads':
        void runSkill('hotLeads', 'Show my hot leads');
        break;
      case 'daily_brief':
        void runSkill('dailyBrief', 'Give me today’s business brief');
        break;
    }
  };

  const firstName = profile?.fullName?.trim().split(' ')[0] || 'there';

  return (
    <View className="flex-1 bg-[#F8FAFC]">
      <View style={{ paddingTop: insets.top }} className="bg-white">
        <JeenuChatHeader
          connectedAppsCount={connectedAppsCount}
          walletPaise={recoverySummaryQuery.data?.collectedTodayPaise ?? '0'}
          onPressWallet={() => navigation.navigate('MainTabs', { screen: 'RecoveryTab' })}
          onPressChannels={() => navigation.navigate('OAuthConnections')}
        />
      </View>

      <EmailVerifyBanner />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          ref={scrollRef}
          className="flex-1"
          contentContainerClassName={
            messages.length === 0
              ? 'flex-grow justify-center px-4 py-6'
              : 'gap-3.5 px-4 py-4'
          }
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {messages.length === 0 ? (
            <View className="items-center">
              <Text
                style={{ fontSize: 22, fontWeight: '700', letterSpacing: -0.3 }}
                className="text-center text-[#0F172A]"
              >
                Hi {firstName}, how can I help?
              </Text>
            </View>
          ) : (
            <>
              {messages.map((msg) =>
                msg.role === 'user' ? (
                  <View key={msg.id} className="items-end">
                    <View className="max-w-[84%] rounded-2xl rounded-tr-sm border border-[#2563EB]/25 bg-[#EFF6FF] px-3.5 py-2.5">
                      <Text
                        style={{ fontSize: 14, lineHeight: 20, fontWeight: '500' }}
                        className="text-[#0F172A]"
                      >
                        {msg.text}
                      </Text>
                    </View>
                  </View>
                ) : (
                  <View key={msg.id} className="flex-row items-start gap-2.5">
                    <View className="pt-0.5">
                      <JeenuAvatar size="sm" />
                    </View>
                    <View className="flex-1">
                      <Text
                        style={{ fontSize: 14, lineHeight: 20 }}
                        className="text-[#0F172A]"
                      >
                        {msg.text}
                      </Text>
                      {msg.card ? (
                        <SkillActionCard
                          data={msg.card}
                          onTriggerSkill={(skill) => {
                            const found = QUICK_SKILLS.find((s) => s.key === skill);
                            void runSkill(skill, found?.prompt ?? skill);
                          }}
                          onOpenLeads={() =>
                            navigation.navigate('MainTabs', { screen: 'LeadsTab' })
                          }
                          onOpenLeadDetail={(leadId) =>
                            navigation.navigate('LeadDetail', { leadId })
                          }
                          onOpenChat={handleOpenChatFromLead}
                          onOpenInvoice={(invoiceId) =>
                            navigation.navigate('InvoiceDetail', { invoiceId })
                          }
                          onOpenDues={() =>
                            navigation.navigate('MainTabs', { screen: 'RecoveryTab' })
                          }
                          onOpenConnections={() =>
                            navigation.navigate('OAuthConnections')
                          }
                          onMutationComplete={invalidateDashboard}
                        />
                      ) : null}
                    </View>
                  </View>
                )
              )}

              {busy ? (
                <View className="flex-row items-center gap-2.5">
                  <JeenuAvatar size="sm" />
                  <View className="flex-row items-center gap-2 rounded-2xl border border-[#E2E8F0] bg-white px-3 py-2">
                    <ActivityIndicator size="small" color="#2563EB" />
                    <Text style={{ fontSize: 12.5 }} className="text-[#64748B]">
                      Jeenu is checking live workspace data...
                    </Text>
                  </View>
                </View>
              ) : null}
            </>
          )}
        </ScrollView>

        <View
          style={{
            paddingBottom: Math.max(insets.bottom - 14, 2)
          }}
          className="bg-[#F8FAFC]"
        >
          <QuickMenuTagsBar
            disabled={busy}
            onSelectTag={handleSelectQuickTag}
          />

          <ChatComposerBar
            onSendText={handleSendText}
            onVoiceAudioReady={(audio) => void handleVoiceAudioReady(audio)}
            onPressPlus={openSidebar}
            busy={busy}
          />
        </View>
      </KeyboardAvoidingView>

      <WorkspaceSwitcherSheet
        visible={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
      />
    </View>
  );
}
