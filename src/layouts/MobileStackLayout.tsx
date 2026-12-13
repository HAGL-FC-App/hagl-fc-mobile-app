import React from 'react';
import { MobileLayout } from './MobileLayout';
import { MobileHeader } from '../components/mobile/MobileHeader';

interface MobileStackLayoutProps {
  title: string;
  onBack: () => void;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
}

export const MobileStackLayout: React.FC<MobileStackLayoutProps> = ({
  title,
  onBack,
  rightSlot,
  children,
}) => {
  return (
    <MobileLayout>
      <MobileHeader title={title} canGoBack onBack={onBack} rightSlot={rightSlot} />
      {children}
    </MobileLayout>
  );
};
