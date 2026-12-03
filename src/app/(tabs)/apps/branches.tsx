import React from 'react';
import { AppScreen } from '../../../components/AppScreen';
import { BranchManagerSection } from '../../../components/BranchManagerSection';
import { FeatureGuard } from '../../../components/FeatureGuard';
import { PageHeader } from '../../../components/PageHeader';

export default function BranchesScreen() {
  return (
    <FeatureGuard requireAdminOrOwner title="Store Branches">
      <AppScreen>
        <PageHeader
          title="Store Branches"
          subtitle="Create branches, add street addresses & pin exact map locations"
        />
        <BranchManagerSection />
      </AppScreen>
    </FeatureGuard>
  );
}
