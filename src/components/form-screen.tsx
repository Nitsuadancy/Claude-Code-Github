import type { ReactElement, ReactNode } from 'react';
import type { RefreshControlProps } from 'react-native';

import { Page } from './page';

/** A form or tool: a large title, scrolling body and a pinned footer (usually a GoldButton). */
export function FormScreen({
  title,
  intro,
  children,
  footer,
  onBack,
  refreshControl,
}: {
  title: string;
  /** A sentence or two under the title. */
  intro?: string;
  children: ReactNode;
  footer?: ReactNode;
  onBack?: () => void;
  refreshControl?: ReactElement<RefreshControlProps>;
}) {
  return (
    <Page title={title} intro={intro} footer={footer} onBack={onBack} refreshControl={refreshControl}>
      {children}
    </Page>
  );
}
