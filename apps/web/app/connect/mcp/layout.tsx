import type { ReactNode } from 'react';
import { StaffProviders } from '@/components/shell/StaffProviders';

export default function McpConnectLayout({ children }: { children: ReactNode }) {
  return <StaffProviders requireAuth={false} route="connect/mcp">{children}</StaffProviders>;
}
