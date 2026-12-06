import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { env } from '../config/env';
import { tokenStorage } from '../services/tokenStorage';

export async function downloadAndShareInvoicePdf(
  invoiceId: string,
  invoiceNumber: string
): Promise<void> {
  const [accessToken, tenantId] = await Promise.all([
    tokenStorage.getAccessToken(),
    tokenStorage.getActiveTenantId()
  ]);

  if (!accessToken || !tenantId) {
    throw new Error('Authentication and workspace context required to download PDF');
  }

  const safeFilename = `${invoiceNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
  const destination = new File(Paths.cache, safeFilename);
  const pdfUrl = `${env.API_BASE_URL.replace(/\/+$/, '')}/billing/invoices/${encodeURIComponent(invoiceId)}/pdf`;

  const downloaded = await File.downloadFileAsync(pdfUrl, destination, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'x-tenant-id': tenantId
    },
    idempotent: true
  });

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('File sharing is not supported on this device');
  }

  await Sharing.shareAsync(downloaded.uri, {
    mimeType: 'application/pdf',
    dialogTitle: `Share ${invoiceNumber}`
  });
}
