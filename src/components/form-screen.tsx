import type { ReactElement, ReactNode } from 'react';
import type { RefreshControlProps } from 'react-native';

import { useMyRestaurant } from '@/state/store';

import { Page } from './page';

/**
 * A form or tool: a large title, scrolling body and a pinned footer (usually a
 * GoldButton). A cook's tools are lit by their own kitchen photo.
 */
export function FormScreen({
  title,
  intro,
  children,
  footer,
  onBack,
  refreshControl,
  ambient,
}: {
  title: string;
  /** A sentence or two under the title. */
  intro?: string;
  children: ReactNode;
  footer?: ReactNode;
  onBack?: () => void;
  refreshControl?: ReactElement<RefreshControlProps>;
  /** Photo that lights the page, if not the cook's own cover. */
  ambient?: string;
}) {
  const mine = useMyRestaurant();
  return (
    <Page title={title} intro={intro} footer={footer} onBack={onBack} refreshControl={refreshControl}
      ambient={ambient ?? mine?.coverUris[0]}
      contentStyle={{ gap: 26 }}>
      {children}
    </Page>
  );
}
