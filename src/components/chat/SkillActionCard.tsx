import {
  ArrowUpRight,
  CheckCircle2,
  Compass,
  FileText,
  Flame,
  IndianRupee,
  Send,
  Sparkles,
  Users
} from 'lucide-react-native';
import { useQuery } from '@tanstack/react-query';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View
} from 'react-native';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import { billingService } from '../../services/billingService';
import { leadService } from '../../services/leadService';
import { recoveryService } from '../../services/recoveryService';
import { tenantService } from '../../services/tenantService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import type { Invoice, VoiceParseDraft } from '../../types/billing.types';
import type { Lead } from '../../types/lead.types';
import type { RecoveryDueItem } from '../../types/recovery.types';
import type { DashboardSummary } from '../../types/tenant.types';
import { formatPaiseToInr } from '../../utils/currency';
import { formatIsoDateInput, formatShortDate } from '../../utils/date';
import { normalizeIndianPhone } from '../../utils/phone';

export type SkillKey =
  | 'dailyBrief'
  | 'discoverLeads'
  | 'hotLeads'
  | 'draftInvoice'
  | 'overdueDues'
  | 'sendUpiLinks';

export type SkillCardData =
  | {
      skill: 'dailyBrief';
      summary: DashboardSummary | null;
      leadsTodayCount: number;
      billedTodayPaise: string;
      overdueTotalPaise: string;
      overdueCount: number;
      collectedTodayPaise: string;
      metaConnected: boolean;
      whatsappConnected: boolean;
      upiConnected: boolean;
    }
  | {
      skill: 'discoverLeads';
      initialCategory: string;
      initialCity: string;
      alreadyQueued: boolean;
    }
  | {
      skill: 'hotLeads';
      leads: Lead[];
      filterLabel: string;
    }
  | {
      skill: 'draftInvoice';
      draft: VoiceParseDraft;
    }
  | {
      skill: 'overdueDues';
      dues: RecoveryDueItem[];
      overdueTotalPaise: string;
      overdueCount: number;
    }
  | {
      skill: 'sendUpiLinks';
      dues: RecoveryDueItem[];
    };

export interface SkillActionCardProps {
  data: SkillCardData;
  onTriggerSkill: (skill: SkillKey) => void;
  onOpenLeads: () => void;
  onOpenLeadDetail: (leadId: string) => void;
  onOpenChat: (lead: Lead) => void;
  onOpenInvoice: (invoiceId: string) => void;
  onOpenDues: () => void;
  onOpenConnections: () => void;
  onMutationComplete?: () => void;
}

const PRESET_CATEGORIES = ['Hardware Shops', 'Textiles', 'Electricals', 'Clinics'];

export function SkillActionCard({
  data,
  onTriggerSkill,
  onOpenLeads,
  onOpenLeadDetail,
  onOpenChat,
  onOpenInvoice,
  onOpenDues,
  onOpenConnections,
  onMutationComplete
}: SkillActionCardProps): React.JSX.Element {
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);

  const upiQuery = useQuery({
    queryKey: ['upi-config', activeTenantId],
    queryFn: () => tenantService.getUpiConfig(),
    enabled: Boolean(activeTenantId) && data.skill === 'sendUpiLinks',
    staleTime: 15000
  });

  const [category, setCategory] = useState(
    data.skill === 'discoverLeads' ? data.initialCategory : ''
  );
  const [city, setCity] = useState(
    data.skill === 'discoverLeads' ? data.initialCity : ''
  );
  const [discoverBusy, setDiscoverBusy] = useState(false);
  const [discoverQueued, setDiscoverQueued] = useState(
    data.skill === 'discoverLeads' ? data.alreadyQueued : false
  );

  const [outreachBusy, setOutreachBusy] = useState(false);
  const [outreachSent, setOutreachSent] = useState(false);

  const [customerPhoneInput, setCustomerPhoneInput] = useState(
    data.skill === 'draftInvoice'
      ? data.draft.matchedLead?.contactPhone ?? data.draft.customer.contactPhone ?? ''
      : ''
  );
  const [invoiceBusy, setInvoiceBusy] = useState(false);
  const [createdInvoice, setCreatedInvoice] = useState<Invoice | null>(null);

  const [sentDueIds, setSentDueIds] = useState<Record<string, boolean>>({});
  const [paidDueIds, setPaidDueIds] = useState<Record<string, boolean>>({});
  const [sendingDueId, setSendingDueId] = useState<string | null>(null);
  const [markingPaidId, setMarkingPaidId] = useState<string | null>(null);
  const [sendingAllUpi, setSendingAllUpi] = useState(false);

  if (data.skill === 'dailyBrief') {
    return (
      <View className="mt-2 gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-3.5">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-1.5">
            <Sparkles size={15} strokeWidth={2} color="#2563EB" />
            <Text style={{ fontSize: 13.5, fontWeight: '700' }} className="text-[#0F172A]">
              Today&apos;s Business Brief
            </Text>
          </View>
          <Text style={{ fontSize: 11, fontWeight: '600' }} className="text-[#16A34A]">
            Live
          </Text>
        </View>

        <View className="flex-row flex-wrap gap-2">
          <View className="min-w-[47%] flex-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
            <Text style={{ fontSize: 11, fontWeight: '500' }} className="text-[#64748B]">
              Leads Today
            </Text>
            <Text
              style={{ fontSize: 18, fontWeight: '700', fontVariant: ['tabular-nums'] }}
              className="mt-0.5 text-[#0F172A]"
            >
              {data.leadsTodayCount}
            </Text>
            <Text style={{ fontSize: 11 }} className="text-[#475569]">
              {data.summary?.hotLeads ?? 0} hot leads
            </Text>
          </View>

          <View className="min-w-[47%] flex-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
            <Text style={{ fontSize: 11, fontWeight: '500' }} className="text-[#64748B]">
              Collected Today
            </Text>
            <Text
              numberOfLines={1}
              style={{ fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] }}
              className="mt-0.5 text-[#16A34A]"
            >
              {formatPaiseToInr(data.collectedTodayPaise)}
            </Text>
            <Text style={{ fontSize: 11 }} className="text-[#475569]">
              Billed {formatPaiseToInr(data.billedTodayPaise)}
            </Text>
          </View>

          <View className="min-w-[47%] flex-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
            <Text style={{ fontSize: 11, fontWeight: '500' }} className="text-[#64748B]">
              Overdue Dues
            </Text>
            <Text
              numberOfLines={1}
              style={{ fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] }}
              className="mt-0.5 text-[#D97706]"
            >
              {formatPaiseToInr(data.overdueTotalPaise)}
            </Text>
            <Text style={{ fontSize: 11 }} className="text-[#475569]">
              {data.overdueCount} invoices
            </Text>
          </View>

          <View className="min-w-[47%] flex-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
            <Text style={{ fontSize: 11, fontWeight: '500' }} className="text-[#64748B]">
              Unread Chats
            </Text>
            <Text
              style={{ fontSize: 18, fontWeight: '700', fontVariant: ['tabular-nums'] }}
              className="mt-0.5 text-[#2563EB]"
            >
              {data.summary?.unreadConversations ?? 0}
            </Text>
            <Text style={{ fontSize: 11 }} className="text-[#475569]">
              WhatsApp inbox
            </Text>
          </View>
        </View>

        <View className="flex-row flex-wrap gap-1.5">
          <Pressable
            onPress={() => {
              lightTap();
              onTriggerSkill('hotLeads');
            }}
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5"
            accessibilityRole="button"
          >
            <Text style={{ fontSize: 12, fontWeight: '600' }} className="text-[#0F172A]">
              View Hot Leads
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              lightTap();
              onTriggerSkill('overdueDues');
            }}
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5"
            accessibilityRole="button"
          >
            <Text style={{ fontSize: 12, fontWeight: '600' }} className="text-[#0F172A]">
              Check Overdue Dues
            </Text>
          </Pressable>
          {!data.metaConnected || !data.whatsappConnected || !data.upiConnected ? (
            <Pressable
              onPress={() => {
                lightTap();
                onOpenConnections();
              }}
              className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1.5"
              accessibilityRole="button"
            >
              <Text style={{ fontSize: 12, fontWeight: '600' }} className="text-[#2563EB]">
                Connect Channels
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  }

  if (data.skill === 'discoverLeads') {
    const handleDiscover = async (): Promise<void> => {
      const cat = category.trim();
      const targetCity = city.trim();
      if (cat.length < 2 || targetCity.length < 2) {
        errorPulse();
        showToast({ type: 'error', message: 'Enter both business category and city' });
        return;
      }
      lightTap();
      setDiscoverBusy(true);
      try {
        await leadService.discoverLeads({
          category: cat,
          city: targetCity,
          limit: 25
        });
        successPulse();
        setDiscoverQueued(true);
        onMutationComplete?.();
        showToast({ type: 'success', message: `Finding ${cat} in ${targetCity}` });
      } catch (error) {
        errorPulse();
        showToast({
          type: 'error',
          message: error instanceof Error ? error.message : 'Discovery failed'
        });
      } finally {
        setDiscoverBusy(false);
      }
    };

    return (
      <View className="mt-2 gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-3.5">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-1.5">
            <Compass size={15} strokeWidth={2} color="#2563EB" />
            <Text style={{ fontSize: 13.5, fontWeight: '700' }} className="text-[#0F172A]">
              Discover Local Leads
            </Text>
          </View>
          {discoverQueued ? (
            <View className="rounded-full bg-[#ECFDF5] px-2 py-0.5">
              <Text style={{ fontSize: 11, fontWeight: '600' }} className="text-[#16A34A]">
                Queued
              </Text>
            </View>
          ) : null}
        </View>

        {!discoverQueued ? (
          <>
            <View className="flex-row flex-wrap gap-1.5">
              {PRESET_CATEGORIES.map((preset) => (
                <Pressable
                  key={preset}
                  onPress={() => {
                    lightTap();
                    setCategory(preset);
                  }}
                  className={`rounded-full border px-2.5 py-1 ${
                    category === preset
                      ? 'border-[#2563EB] bg-[#EFF6FF]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC]'
                  }`}
                >
                  <Text
                    style={{ fontSize: 11.5, fontWeight: '600' }}
                    className={category === preset ? 'text-[#2563EB]' : 'text-[#475569]'}
                  >
                    {preset}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View className="gap-2">
              <TextInput
                value={category}
                onChangeText={setCategory}
                placeholder="Business category (e.g. Textiles)"
                placeholderTextColor="#64748B"
                style={{ fontSize: 13 }}
                className="min-h-[40px] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[#0F172A]"
              />
              <TextInput
                value={city}
                onChangeText={setCity}
                placeholder="City (e.g. Madurai)"
                placeholderTextColor="#64748B"
                style={{ fontSize: 13 }}
                className="min-h-[40px] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[#0F172A]"
              />
            </View>

            <Pressable
              onPress={() => void handleDiscover()}
              disabled={discoverBusy}
              className="min-h-[42px] flex-row items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4"
              accessibilityRole="button"
            >
              {discoverBusy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Compass size={15} strokeWidth={2} color="#FFFFFF" />
                  <Text style={{ fontSize: 13, fontWeight: '600' }} className="text-white">
                    Find 25 Leads Now
                  </Text>
                </>
              )}
            </Pressable>
          </>
        ) : (
          <View className="gap-2.5">
            <Text style={{ fontSize: 12.5, lineHeight: 18 }} className="text-[#475569]">
              Searching for {category || data.initialCategory} in {city || data.initialCity}. New leads will sync to your Leads Radar shortly.
            </Text>
            <Pressable
              onPress={() => {
                lightTap();
                onOpenLeads();
              }}
              className="min-h-[38px] flex-row items-center justify-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3"
              accessibilityRole="button"
            >
              <Text style={{ fontSize: 12.5, fontWeight: '600' }} className="text-[#0F172A]">
                Open Leads Radar
              </Text>
              <ArrowUpRight size={14} strokeWidth={2} color="#0F172A" />
            </Pressable>
          </View>
        )}
      </View>
    );
  }

  if (data.skill === 'hotLeads') {
    const handleLaunchOutreach = async (): Promise<void> => {
      const ids = data.leads.map((l) => l.id);
      if (ids.length === 0 || outreachSent) {
        return;
      }
      lightTap();
      setOutreachBusy(true);
      try {
        const result = await leadService.launchOutreach(ids);
        successPulse();
        setOutreachSent(true);
        onMutationComplete?.();
        showToast({
          type: 'success',
          message: `Queued WhatsApp outreach for ${result.queuedCount} leads`
        });
      } catch (error) {
        errorPulse();
        showToast({
          type: 'error',
          message: error instanceof Error ? error.message : 'Outreach failed'
        });
      } finally {
        setOutreachBusy(false);
      }
    };

    return (
      <View className="mt-2 gap-2.5 rounded-2xl border border-[#E2E8F0] bg-white p-3.5">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-1.5">
            <Flame size={15} strokeWidth={2} color="#D97706" />
            <Text style={{ fontSize: 13.5, fontWeight: '700' }} className="text-[#0F172A]">
              {data.filterLabel}
            </Text>
          </View>
          <Text
            style={{ fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] }}
            className="text-[#64748B]"
          >
            {data.leads.length} shown
          </Text>
        </View>

        {data.leads.length === 0 ? (
          <View className="gap-2 rounded-xl bg-[#F8FAFC] p-3">
            <Text style={{ fontSize: 12.5 }} className="text-[#475569]">
              No matching leads yet. Run lead discovery or link Meta Ads to start pulling leads.
            </Text>
            <Pressable
              onPress={() => {
                lightTap();
                onTriggerSkill('discoverLeads');
              }}
              className="self-start rounded-lg bg-[#2563EB] px-3 py-1.5"
              accessibilityRole="button"
            >
              <Text style={{ fontSize: 12, fontWeight: '600' }} className="text-white">
                Discover Leads
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            {data.leads.map((lead) => (
              <Pressable
                key={lead.id}
                onPress={() => {
                  lightTap();
                  if (lead.conversation?.id) {
                    onOpenChat(lead);
                  } else {
                    onOpenLeadDetail(lead.id);
                  }
                }}
                className="flex-row items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5"
                accessibilityRole="button"
              >
                <View className="flex-1 pr-2">
                  <Text
                    numberOfLines={1}
                    style={{ fontSize: 13, fontWeight: '600' }}
                    className="text-[#0F172A]"
                  >
                    {lead.contactName}
                  </Text>
                  <Text numberOfLines={1} style={{ fontSize: 11.5 }} className="text-[#64748B]">
                    {[lead.companyName, lead.city].filter(Boolean).join(' · ') ||
                      lead.source.label}
                  </Text>
                </View>

                <View className="flex-row items-center gap-2">
                  <View
                    className={`rounded-full px-2 py-0.5 ${
                      lead.status === 'HOT'
                        ? 'bg-[#FFF7ED]'
                        : lead.status === 'CONVERTED'
                          ? 'bg-[#ECFDF5]'
                          : 'bg-[#EFF6FF]'
                    }`}
                  >
                    <Text
                      style={{ fontSize: 10.5, fontWeight: '700' }}
                      className={
                        lead.status === 'HOT'
                          ? 'text-[#D97706]'
                          : lead.status === 'CONVERTED'
                            ? 'text-[#16A34A]'
                            : 'text-[#2563EB]'
                      }
                    >
                      {lead.status}
                    </Text>
                  </View>
                  <ArrowUpRight size={14} strokeWidth={2} color="#64748B" />
                </View>
              </Pressable>
            ))}

            <View className="flex-row gap-2 pt-0.5">
              <Pressable
                onPress={() => void handleLaunchOutreach()}
                disabled={outreachBusy || outreachSent}
                className={`min-h-[38px] flex-1 flex-row items-center justify-center gap-1.5 rounded-xl px-3 ${
                  outreachSent ? 'bg-[#16A34A]' : 'bg-[#2563EB]'
                }`}
                accessibilityRole="button"
              >
                {outreachBusy ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : outreachSent ? (
                  <>
                    <CheckCircle2 size={14} strokeWidth={2} color="#FFFFFF" />
                    <Text style={{ fontSize: 12, fontWeight: '600' }} className="text-white">
                      Outreach Queued
                    </Text>
                  </>
                ) : (
                  <>
                    <Send size={13} strokeWidth={2} color="#FFFFFF" />
                    <Text style={{ fontSize: 12, fontWeight: '600' }} className="text-white">
                      Launch AI Outreach
                    </Text>
                  </>
                )}
              </Pressable>

              <Pressable
                onPress={() => {
                  lightTap();
                  onOpenLeads();
                }}
                className="min-h-[38px] flex-row items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-3"
                accessibilityRole="button"
              >
                <Users size={14} strokeWidth={2} color="#0F172A" />
              </Pressable>
            </View>
          </>
        )}
      </View>
    );
  }

  if (data.skill === 'draftInvoice') {
    const draft = data.draft;
    const customerName =
      draft.matchedLead?.contactName ?? draft.customer.contactName ?? 'Customer';
    const hasMatchedLead = Boolean(draft.matchedLeadId);

    const handleCreateInvoice = async (sendImmediately: boolean): Promise<void> => {
      if (invoiceBusy || createdInvoice) {
        return;
      }
      const normalizedPhone = normalizeIndianPhone(customerPhoneInput);
      if (!hasMatchedLead && !normalizedPhone) {
        errorPulse();
        showToast({
          type: 'error',
          message: 'Enter a valid 10-digit customer WhatsApp number'
        });
        return;
      }

      lightTap();
      setInvoiceBusy(true);
      try {
        const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(draft.dueDate)
          ? draft.dueDate
          : formatIsoDateInput(new Date(Date.now() + 7 * 86400000));

        const res = await billingService.createInvoice({
          ...(draft.matchedLeadId
            ? { leadId: draft.matchedLeadId }
            : {
                customer: {
                  contactName: customerName,
                  contactPhone: normalizedPhone ?? ''
                }
              }),
          dueDate,
          items: draft.items.map((item) => ({
            itemName: item.itemName,
            quantity: item.quantity,
            unitPricePaise: item.unitPricePaise,
            taxRateBps: item.taxRateBps
          })),
          sourceType: 'VOICE_AI',
          rawVoiceTranscript: draft.rawVoiceTranscript,
          sendImmediately
        });

        successPulse();
        setCreatedInvoice(res.invoice);
        onMutationComplete?.();
        showToast({
          type: 'success',
          message: sendImmediately
            ? `Invoice ${res.invoice.invoiceNumber} sent via WhatsApp`
            : `Draft ${res.invoice.invoiceNumber} saved`
        });
      } catch (error) {
        errorPulse();
        showToast({
          type: 'error',
          message: error instanceof Error ? error.message : 'Unable to create invoice'
        });
      } finally {
        setInvoiceBusy(false);
      }
    };

    return (
      <View className="mt-2 gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-3.5">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-1.5">
            <FileText size={15} strokeWidth={2} color="#2563EB" />
            <Text style={{ fontSize: 13.5, fontWeight: '700' }} className="text-[#0F172A]">
              {createdInvoice
                ? `Invoice ${createdInvoice.invoiceNumber}`
                : 'Invoice Draft Ready'}
            </Text>
          </View>
          <Text
            style={{ fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] }}
            className="text-[#16A34A]"
          >
            {formatPaiseToInr(draft.totalPaise)}
          </Text>
        </View>

        <View className="rounded-xl bg-[#F8FAFC] p-2.5">
          <Text style={{ fontSize: 12.5, fontWeight: '600' }} className="text-[#0F172A]">
            {customerName}
          </Text>
          <Text style={{ fontSize: 11.5 }} className="text-[#64748B]">
            Due {formatShortDate(draft.dueDate) || draft.dueDate}
          </Text>
        </View>

        <View className="gap-1.5">
          {draft.items.map((item, idx) => (
            <View
              key={`${item.itemName}-${idx}`}
              className="flex-row items-center justify-between border-b border-[#F1F5F9] pb-1.5"
            >
              <View className="flex-1 pr-2">
                <Text style={{ fontSize: 12.5, fontWeight: '500' }} className="text-[#0F172A]">
                  {item.itemName}
                </Text>
                <Text
                  style={{ fontSize: 11, fontVariant: ['tabular-nums'] }}
                  className="text-[#64748B]"
                >
                  Qty {item.quantity} × {formatPaiseToInr(item.unitPricePaise)}
                </Text>
              </View>
              <Text
                style={{ fontSize: 12.5, fontWeight: '600', fontVariant: ['tabular-nums'] }}
                className="text-[#0F172A]"
              >
                {formatPaiseToInr(item.lineTotalPaise)}
              </Text>
            </View>
          ))}
        </View>

        <View className="flex-row items-center justify-between">
          <Text style={{ fontSize: 11.5 }} className="text-[#64748B]">
            GST {formatPaiseToInr(draft.taxPaise)} · Subtotal{' '}
            {formatPaiseToInr(draft.subtotalPaise)}
          </Text>
        </View>

        {!createdInvoice ? (
          <>
            {!hasMatchedLead ? (
              <TextInput
                value={customerPhoneInput}
                onChangeText={setCustomerPhoneInput}
                placeholder="Customer 10-digit mobile for WhatsApp"
                placeholderTextColor="#64748B"
                keyboardType="phone-pad"
                style={{ fontSize: 13 }}
                className="min-h-[40px] rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[#0F172A]"
              />
            ) : null}

            <View className="flex-row gap-2">
              <Pressable
                onPress={() => void handleCreateInvoice(false)}
                disabled={invoiceBusy}
                className="min-h-[38px] flex-1 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3"
                accessibilityRole="button"
              >
                <Text style={{ fontSize: 12, fontWeight: '600' }} className="text-[#0F172A]">
                  Save Draft
                </Text>
              </Pressable>

              <Pressable
                onPress={() => void handleCreateInvoice(true)}
                disabled={invoiceBusy}
                className="min-h-[38px] flex-[1.5] flex-row items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-3"
                accessibilityRole="button"
              >
                {invoiceBusy ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Send size={13} strokeWidth={2} color="#FFFFFF" />
                    <Text style={{ fontSize: 12, fontWeight: '600' }} className="text-white">
                      Confirm & Send
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          </>
        ) : (
          <Pressable
            onPress={() => {
              lightTap();
              onOpenInvoice(createdInvoice.id);
            }}
            className="min-h-[38px] flex-row items-center justify-center gap-1.5 rounded-xl bg-[#ECFDF5] px-3"
            accessibilityRole="button"
          >
            <CheckCircle2 size={14} strokeWidth={2} color="#16A34A" />
            <Text style={{ fontSize: 12.5, fontWeight: '600' }} className="text-[#16A34A]">
              Open Invoice
            </Text>
          </Pressable>
        )}
      </View>
    );
  }

  const handleSendSingleUpi = async (dueId: string): Promise<void> => {
    if (sendingDueId || sentDueIds[dueId]) {
      return;
    }
    lightTap();
    setSendingDueId(dueId);
    try {
      await recoveryService.createAndSendPaymentLink(dueId);
      successPulse();
      setSentDueIds((prev) => ({ ...prev, [dueId]: true }));
      onMutationComplete?.();
      showToast({ type: 'success', message: 'UPI payment link sent on WhatsApp' });
    } catch (error) {
      errorPulse();
      showToast({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to send UPI link'
      });
    } finally {
      setSendingDueId(null);
    }
  };

  if (data.skill === 'overdueDues') {
    return (
      <View className="mt-2 gap-2.5 rounded-2xl border border-[#E2E8F0] bg-white p-3.5">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-1.5">
            <IndianRupee size={15} strokeWidth={2} color="#D97706" />
            <Text style={{ fontSize: 13.5, fontWeight: '700' }} className="text-[#0F172A]">
              Overdue Dues
            </Text>
          </View>
          <Text
            style={{ fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] }}
            className="text-[#D97706]"
          >
            {formatPaiseToInr(data.overdueTotalPaise)}
          </Text>
        </View>

        {data.dues.length === 0 ? (
          <Text style={{ fontSize: 12.5 }} className="text-[#16A34A]">
            Zero overdue invoices right now.
          </Text>
        ) : (
          data.dues.map((due) => {
            const sent = Boolean(sentDueIds[due.id]);
            const sending = sendingDueId === due.id;
            return (
              <View
                key={due.id}
                className="flex-row items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5"
              >
                <Pressable
                  onPress={() => onOpenInvoice(due.id)}
                  className="flex-1 pr-2"
                  accessibilityRole="button"
                >
                  <Text
                    numberOfLines={1}
                    style={{ fontSize: 13, fontWeight: '600' }}
                    className="text-[#0F172A]"
                  >
                    {due.lead.contactName}
                  </Text>
                  <Text
                    style={{ fontSize: 11.5, fontVariant: ['tabular-nums'] }}
                    className="text-[#64748B]"
                  >
                    {due.invoiceNumber} · {formatPaiseToInr(due.totalPaise)}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => void handleSendSingleUpi(due.id)}
                  disabled={sending || sent}
                  className={`min-h-[32px] items-center justify-center rounded-lg px-2.5 ${
                    sent ? 'bg-[#ECFDF5]' : 'bg-[#2563EB]'
                  }`}
                  accessibilityRole="button"
                >
                  {sending ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text
                      style={{ fontSize: 11.5, fontWeight: '600' }}
                      className={sent ? 'text-[#16A34A]' : 'text-white'}
                    >
                      {sent ? 'Sent' : 'Send UPI'}
                    </Text>
                  )}
                </Pressable>
              </View>
            );
          })
        )}

        <Pressable
          onPress={() => {
            lightTap();
            onOpenDues();
          }}
          className="min-h-[36px] flex-row items-center justify-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3"
          accessibilityRole="button"
        >
          <Text style={{ fontSize: 12, fontWeight: '600' }} className="text-[#0F172A]">
            Open All Dues
          </Text>
          <ArrowUpRight size={14} strokeWidth={2} color="#0F172A" />
        </Pressable>
      </View>
    );
  }

  const handleMarkPaidSingle = async (invoiceId: string): Promise<void> => {
    if (markingPaidId) {
      return;
    }
    lightTap();
    setMarkingPaidId(invoiceId);
    try {
      await recoveryService.markInvoicePaid(invoiceId);
      setPaidDueIds((prev) => ({ ...prev, [invoiceId]: true }));
      successPulse();
      onMutationComplete?.();
      showToast({ type: 'success', message: 'Marked as Paid' });
    } catch (error) {
      errorPulse();
      showToast({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to mark invoice paid'
      });
    } finally {
      setMarkingPaidId(null);
    }
  };

  const handleSendAllUpi = async (): Promise<void> => {
    const pending = data.dues.filter((d) => !sentDueIds[d.id] && !paidDueIds[d.id]);
    if (pending.length === 0 || sendingAllUpi) {
      return;
    }
    lightTap();
    setSendingAllUpi(true);
    let sentCount = 0;
    try {
      for (const due of pending) {
        await recoveryService.createAndSendPaymentLink(due.id);
        setSentDueIds((prev) => ({ ...prev, [due.id]: true }));
        sentCount += 1;
      }
      successPulse();
      onMutationComplete?.();
      showToast({
        type: 'success',
        message: `Sent ${sentCount} WhatsApp UPI ${sentCount === 1 ? 'follow-up' : 'follow-ups'}`
      });
    } catch (error) {
      errorPulse();
      showToast({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to send UPI follow-ups'
      });
    } finally {
      setSendingAllUpi(false);
    }
  };

  const savedUpiId = upiQuery.data?.upiId;

  return (
    <View className="mt-2 gap-2.5 rounded-2xl border border-[#E2E8F0] bg-white p-3.5">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-1.5">
          <Send size={14} strokeWidth={2} color="#16A34A" />
          <Text style={{ fontSize: 13.5, fontWeight: '700' }} className="text-[#0F172A]">
            UPI Payment Follow-Ups
          </Text>
        </View>
        <Text
          style={{ fontSize: 11.5, fontWeight: '600', fontVariant: ['tabular-nums'] }}
          className="text-[#64748B]"
        >
          {data.dues.length} unpaid
        </Text>
      </View>

      {savedUpiId ? (
        <View className="flex-row items-center justify-between rounded-xl bg-[#ECFDF5] px-3 py-2">
          <Text style={{ fontSize: 11.5, fontWeight: '600' }} className="text-[#16A34A]">
            UPI ID: {savedUpiId}
          </Text>
          <Text style={{ fontSize: 11 }} className="text-[#15803D]">
            Direct ₹0 fee
          </Text>
        </View>
      ) : upiQuery.isFetched ? (
        <Pressable
          onPress={() => {
            lightTap();
            onOpenConnections();
          }}
          className="flex-row items-center justify-between rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2"
          accessibilityRole="button"
        >
          <Text style={{ fontSize: 11.5, fontWeight: '600' }} className="text-[#B45309]">
            Add your UPI ID to send payment links
          </Text>
          <Text style={{ fontSize: 11.5, fontWeight: '700' }} className="text-[#2563EB]">
            Add UPI ID
          </Text>
        </Pressable>
      ) : null}

      {data.dues.length === 0 ? (
        <Text style={{ fontSize: 12.5 }} className="text-[#16A34A]">
          All invoices are already paid.
        </Text>
      ) : (
        <>
          {data.dues.map((due) => {
            const sent = Boolean(sentDueIds[due.id]);
            const paid = Boolean(paidDueIds[due.id]);
            const sending = sendingDueId === due.id;
            const markingPaid = markingPaidId === due.id;
            return (
              <View
                key={due.id}
                className="gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5"
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-1 pr-2">
                    <Text
                      numberOfLines={1}
                      style={{ fontSize: 12.5, fontWeight: '600' }}
                      className="text-[#0F172A]"
                    >
                      {due.lead.contactName}
                    </Text>
                    <Text
                      style={{ fontSize: 11, fontVariant: ['tabular-nums'] }}
                      className="text-[#64748B]"
                    >
                      {due.invoiceNumber} · {formatPaiseToInr(due.totalPaise)}
                    </Text>
                  </View>
                  {paid ? (
                    <View className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5">
                      <Text style={{ fontSize: 11, fontWeight: '700' }} className="text-[#16A34A]">
                        Paid
                      </Text>
                    </View>
                  ) : null}
                </View>

                {!paid ? (
                  <View className="flex-row gap-2">
                    <Pressable
                      onPress={() => void handleSendSingleUpi(due.id)}
                      disabled={sending || sent || sendingAllUpi || markingPaid}
                      className={`min-h-[32px] flex-1 flex-row items-center justify-center gap-1 rounded-lg px-2.5 ${
                        sent ? 'bg-[#ECFDF5]' : 'bg-[#2563EB]'
                      }`}
                      accessibilityRole="button"
                    >
                      {sending ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Text
                          style={{ fontSize: 11, fontWeight: '600' }}
                          className={sent ? 'text-[#16A34A]' : 'text-white'}
                        >
                          {sent ? 'Follow-Up Sent' : 'Send WhatsApp Follow-Up'}
                        </Text>
                      )}
                    </Pressable>

                    <Pressable
                      onPress={() => void handleMarkPaidSingle(due.id)}
                      disabled={markingPaid || sending}
                      className="min-h-[32px] items-center justify-center rounded-lg border border-[#CBD5E1] bg-white px-2.5"
                      accessibilityRole="button"
                    >
                      {markingPaid ? (
                        <ActivityIndicator size="small" color="#16A34A" />
                      ) : (
                        <Text style={{ fontSize: 11, fontWeight: '600' }} className="text-[#0F172A]">
                          Mark as Paid
                        </Text>
                      )}
                    </Pressable>
                  </View>
                ) : null}
              </View>
            );
          })}

          <Pressable
            onPress={() => void handleSendAllUpi()}
            disabled={
              sendingAllUpi ||
              data.dues.every((d) => sentDueIds[d.id] || paidDueIds[d.id])
            }
            className="min-h-[40px] flex-row items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-3"
            accessibilityRole="button"
          >
            {sendingAllUpi ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Send size={14} strokeWidth={2} color="#FFFFFF" />
                <Text style={{ fontSize: 12.5, fontWeight: '600' }} className="text-white">
                  {data.dues.every((d) => sentDueIds[d.id] || paidDueIds[d.id])
                    ? 'All Follow-Ups Sent'
                    : `Send All WhatsApp Follow-Ups (${
                        data.dues.filter((d) => !sentDueIds[d.id] && !paidDueIds[d.id]).length
                      })`}
                </Text>
              </>
            )}
          </Pressable>
        </>
      )}
    </View>
  );
}
