import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { MakhiAuthHeader } from '../brand/makhi-ui';

export function PrivacyView() {
  return (
    <div className="min-h-screen makhi-screen flex flex-col">
      <MakhiAuthHeader />

      <div className="flex-1 px-6 py-8 bg-white">
        <div className="max-w-md mx-auto">
          <Link
            to="/"
            className="inline-flex items-center text-[var(--makhi-brown)] hover:text-[var(--makhi-brown-dark)] mb-6"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Sign In
          </Link>

          <h2 className="text-2xl font-bold text-[var(--makhi-brown-dark)] mb-4">Privacy Policy</h2>

          <div className="space-y-4 text-sm text-[var(--makhi-muted)] leading-relaxed">
            <p>
              Makhi respects your privacy. We collect only the information needed to operate community lending and borrowing,
              including your display name, email, location preferences, and transaction records.
            </p>
            <p>
              You control what others can see through privacy settings on your profile. We do not sell your personal data.
            </p>
            <p>
              Location data is used to help you discover nearby items when you choose to share it. Evidence photos and chat
              messages are stored to support secure handovers and dispute resolution.
            </p>
            <p>
              For questions about your data, use the contact us page or email our support team.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
