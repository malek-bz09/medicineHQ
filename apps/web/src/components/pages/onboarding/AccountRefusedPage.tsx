'use client';

import React from 'react';
import { SignupStatusPage } from './SignupStatusPage';

export const AccountRefusedPage: React.FC = () => {
  return <SignupStatusPage state="failed" />;
};

export default AccountRefusedPage;
