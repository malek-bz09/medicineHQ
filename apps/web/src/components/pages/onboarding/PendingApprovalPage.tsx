'use client';

import React from 'react';
import { SignupStatusPage } from './SignupStatusPage';

export const PendingApprovalPage: React.FC = () => {
  return <SignupStatusPage state="pending" />;
};

export default PendingApprovalPage;
