
import React from 'react';
import { UniversalHeader } from './UniversalHeader';

interface PageHeaderProps {
  showMenu?: boolean;
}

export function PageHeader({ showMenu = true }: PageHeaderProps) {
  return <UniversalHeader />;
}
