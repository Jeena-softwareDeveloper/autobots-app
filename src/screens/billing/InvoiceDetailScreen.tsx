import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Link2, Send, Share2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { AppHeader } from '../../components/layout/AppHeader';
import { SafeBottomContainer } from '../../components/layout/SafeBottomContainer';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Loader } from '../../components/ui/Loader';
import { StatusPill } from '../../components/ui/StatusPill';
import { COLORS } from '../../config/theme';
import { errorPulse, successPulse } from '../../native/haptics';
import { downloadAndShareInvoicePdf } from '../../native/pdfShare';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { billingService } from '../../services/billingService';
import { recoveryService } from '../../services/recoveryService';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import { formatPaiseToInr } from '../../utils/currency';
import { formatShortDate, formatTimeAgoOrClock } from '../../utils/date';
import { formatDisplayPhone } from '../../utils/phone';

type Props = NativeStackScreenProps<AppStackParamList, 'InvoiceDetail'>;

export function InvoiceDetailScreen({ navigation, route }: Props): React.JSX.Element {
  const { invoiceId } = route.params;
  const queryClient = useQueryClient();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);
  const [sharingPdf, setSharingPdf] = useState(false);

  const invoiceQuery = useQuery({
    queryKey: ['invoice-detail', activeTenantId, invoiceId],
    queryFn: () => billingService.getInvoice(invoiceId),
    enabled: Boolean(activeTenantId && invoiceId)
  });

  const resendMutation = useMutation({
    mutationFn: () => billingService.resendInvoice(invoiceId),
    onSuccess: () => {
      successPulse();
      showToast({ type: 'success', message: 'Invoice queued for WhatsApp delivery' });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const paymentLinkMutation = useMutation({
    mutationFn: () => recoveryService.createAndSendPaymentLink(invoiceId),
    onSuccess: () => {
      successPulse();
      void queryClient.invalidateQueries({
        queryKey: ['invoice-detail', activeTenantId, invoiceId]
      });
      showToast({ type: 'success', message: 'UPI payment link queued for dispatch' });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const markPaidMutation = useMutation({
    mutationFn: () => recoveryService.markInvoicePaid(invoiceId),
    onSuccess: () => {
      successPulse();
      void queryClient.invalidateQueries({
        queryKey: ['invoice-detail', activeTenantId, invoiceId]
      });
      void queryClient.invalidateQueries({ queryKey: ['invoices', activeTenantId] });
      void queryClient.invalidateQueries({ queryKey: ['recovery-dues', activeTenantId] });
      void queryClient.invalidateQueries({
        queryKey: ['recovery-summary', activeTenantId]
      });
      void queryClient.invalidateQueries({
        queryKey: ['dashboard-summary', activeTenantId]
      });
      showToast({ type: 'success', message: 'Invoice marked as Paid' });
    },
    onError: (error: Error) => {
      errorPulse();
      showToast({ type: 'error', message: error.message });
    }
  });

  const invoice = invoiceQuery.data;

  const handleSharePdf = async (): Promise<void> => {
    if (!invoice || sharingPdf) {
      return;
    }
    setSharingPdf(true);
    try {
      await downloadAndShareInvoicePdf(invoice.id, invoice.invoiceNumber);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to share PDF';
      showToast({ type: 'error', message: msg });
    } finally {
      setSharingPdf(false);
    }
  };

  return (
    <ScreenWrapper
      edges={['top', 'bottom']}
      scrollable
      header={
        <AppHeader
          variant="contextual"
          title={invoice?.invoiceNumber ?? 'Invoice Details'}
          subtitle={invoice?.lead.contactName}
          onBack={() => navigation.goBack()}
          rightAction={
            invoice ? (
              <TouchableOpacity
                onPress={() => void handleSharePdf()}
                disabled={sharingPdf}
                className="min-h-[48px] min-w-[48px] items-center justify-center rounded-full"
                accessibilityRole="button"
                accessibilityLabel="Share invoice PDF"
              >
                <Share2 size={20} color={COLORS.primary} />
              </TouchableOpacity>
            ) : undefined
          }
        />
      }
      bottomBar={
        invoice ? (
          <SafeBottomContainer>
            <View className="flex-row gap-2">
              <Button
                label="Resend PDF"
                variant="outline"
                loading={resendMutation.isPending}
                leftIcon={<Send size={14} color={COLORS.primary} />}
                onPress={() => resendMutation.mutate()}
                className="flex-1"
              />
              {invoice.status !== 'PAID' ? (
                <>
                  <Button
                    label="UPI Link"
                    variant="secondary"
                    loading={paymentLinkMutation.isPending}
                    leftIcon={<Link2 size={14} color={COLORS.primary} />}
                    onPress={() => paymentLinkMutation.mutate()}
                    className="flex-1"
                  />
                  <Button
                    label="Mark Paid"
                    variant="primary"
                    loading={markPaidMutation.isPending}
                    leftIcon={<CheckCircle2 size={14} color="#FFFFFF" />}
                    onPress={() => markPaidMutation.mutate()}
                    className="flex-1"
                  />
                </>
              ) : null}
            </View>
          </SafeBottomContainer>
        ) : undefined
      }
      contentClassName="gap-4"
    >
      {invoiceQuery.isLoading || !invoice ? (
        <Loader label="Loading invoice..." />
      ) : (
        <>
          <Card className="gap-2.5">
            <View className="flex-row items-start justify-between">
              <View className="flex-1 pr-2">
                <Text className="font-heading-bold text-lg text-ink">
                  {invoice.lead.contactName}
                </Text>
                <Text className="font-sans text-xs text-secondary">
                  {formatDisplayPhone(invoice.lead.contactPhone)}
                </Text>
              </View>
              <StatusPill status={invoice.status} />
            </View>
            <View className="flex-row flex-wrap gap-2">
              <Badge label={`Due ${formatShortDate(invoice.dueDate)}`} tone="neutral" />
              <Badge
                label={`Created by ${invoice.createdByProfile.fullName || 'Owner'}`}
                tone="primary"
              />
            </View>
          </Card>

          <Card>
            <Text className="mb-3 font-heading text-sm text-ink">
              GST Itemized Breakdown
            </Text>
            {(invoice.items ?? []).map((item, idx) => (
              <View
                key={item.id ?? `${idx}`}
                className="flex-row items-center justify-between border-b border-border py-2.5"
              >
                <View className="flex-1 pr-3">
                  <Text className="font-sans-medium text-sm text-ink">
                    {item.itemName}
                  </Text>
                  <Text className="font-sans text-xs text-muted">
                    {String(item.quantity)} x{' '}
                    {formatPaiseToInr(item.unitPricePaise, { alwaysShowPaise: true })} •
                    GST {(item.taxRateBps / 100).toFixed(0)}%
                  </Text>
                </View>
                <Text className="font-sans-semibold text-sm text-ink">
                  {formatPaiseToInr(item.lineTotalPaise, { alwaysShowPaise: true })}
                </Text>
              </View>
            ))}

            <View className="mt-3 gap-1.5">
              <View className="flex-row justify-between">
                <Text className="font-sans text-xs text-secondary">Subtotal</Text>
                <Text className="font-sans-medium text-xs text-ink">
                  {formatPaiseToInr(invoice.subtotalPaise, { alwaysShowPaise: true })}
                </Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="font-sans text-xs text-secondary">GST Tax</Text>
                <Text className="font-sans-medium text-xs text-ink">
                  {formatPaiseToInr(invoice.taxPaise, { alwaysShowPaise: true })}
                </Text>
              </View>
              <View className="mt-1.5 flex-row justify-between border-t border-border pt-2">
                <Text className="font-heading text-sm text-ink">Grand Total</Text>
                <Text className="font-heading-bold text-base text-primary">
                  {formatPaiseToInr(invoice.totalPaise, { alwaysShowPaise: true })}
                </Text>
              </View>
            </View>
          </Card>

          {(invoice.paymentLinks ?? []).length > 0 ? (
            <Card>
              <Text className="mb-2 font-heading text-sm text-ink">Payment Links</Text>
              {invoice.paymentLinks!.map((link) => (
                <View
                  key={link.id}
                  className="flex-row items-center justify-between border-b border-border py-2"
                >
                  <View className="flex-1 pr-2">
                    <Text className="font-sans-semibold text-xs text-ink">
                      {link.provider} • {formatPaiseToInr(link.amountPaise)}
                    </Text>
                    <Text numberOfLines={1} className="font-sans text-xs text-primary">
                      {link.shortUrl}
                    </Text>
                  </View>
                  <StatusPill status={link.status} />
                </View>
              ))}
            </Card>
          ) : null}

          {(invoice.recoveryLogs ?? []).length > 0 ? (
            <Card>
              <Text className="mb-2 font-heading text-sm text-ink">
                Recovery Timeline
              </Text>
              {invoice.recoveryLogs!.map((log) => (
                <View
                  key={log.id}
                  className="flex-row items-center justify-between border-b border-border py-2"
                >
                  <View>
                    <Text className="font-sans-medium text-xs text-ink">
                      {log.channel} • {log.reminderStage.replace('_', ' ')}
                    </Text>
                    <Text className="font-sans text-[11px] text-muted">
                      {formatTimeAgoOrClock(log.sentAt)}
                    </Text>
                  </View>
                  <Badge label={log.deliveryStatus} tone="success" />
                </View>
              ))}
            </Card>
          ) : null}
        </>
      )}
    </ScreenWrapper>
  );
}
