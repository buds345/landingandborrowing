import React, { useState } from 'react';
import { Link } from 'react-router-dom';

export const APP_NAME = 'Makhi';
export const APP_TAGLINE = 'Community powered lending & borrowing';

export function MakhiLogo({ size = 'lg' }: { size?: 'sm' | 'lg' }) {
  const [hasError, setHasError] = useState(false);
  const sizeClass = size === 'lg' ? 'w-16 h-16' : 'w-10 h-10';

  if (hasError) {
    const box = size === 'lg' ? 'w-16 h-16 text-3xl' : 'w-10 h-10 text-lg';
    return (
      <div className={`${box} rounded-xl bg-[var(--makhi-brown)] text-white font-bold flex items-center justify-center shadow-sm`}>
        M
      </div>
    );
  }

  return (
    <img
      src="/logo3.png"
      alt="Makhi Logo"
      className={`${sizeClass} rounded-xl object-contain`}
      onError={() => setHasError(true)}
    />
  );
}

export function MakhiAuthHeader() {
  return (
    <div style={{ background: 'var(--makhi-beige-cream)' }} className="px-6 pt-10 pb-8 text-center">
      <div className="max-w-md mx-auto flex flex-col items-center">
        <MakhiLogo />
        <p className="mt-3 text-sm text-[var(--makhi-muted)]">{APP_TAGLINE}</p>
      </div>
    </div>
  );
}

export function MakhiAppHeader({
  displayName,
  rightSlot,
}: {
  displayName?: string;
  rightSlot?: React.ReactNode;
}) {
  const initials = (displayName || 'UN')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div style={{ background: 'var(--makhi-beige-cream)' }} className="px-4 py-4 border-b border-[var(--makhi-border)]">
      <div className="flex items-center justify-between gap-3">
        <div className="w-10 h-10 rounded-full border-2 border-[var(--makhi-thee-brown)] text-white flex items-center justify-center text-xs font-bold" style={{ background: 'var(--makhi-thee-brown)' }}>
          {initials}
        </div>
        <h1 className="text-2xl font-bold text-[var(--makhi-brown-dark)]">{APP_NAME}</h1>
        {rightSlot || <div className="w-10 h-10 flex-shrink-0" aria-hidden />}
      </div>
    </div>
  );
}

export function MakhiNavDots({ activeIndex = 0 }: { activeIndex?: number }) {
  return (
    <div className="flex items-center justify-center gap-2 py-3">
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className={`rounded-full transition-all ${
            index === activeIndex
              ? 'w-2.5 h-2.5 bg-[var(--makhi-brown)]'
              : 'w-2 h-2 bg-[var(--makhi-border)]'
          }`}
        />
      ))}
    </div>
  );
}

export function MakhiAuthLinks({
  onRegister,
}: {
  onRegister?: () => void;
}) {
  return (
    <div className="flex items-center justify-center gap-4 text-sm">
      {onRegister ? (
        <button type="button" onClick={onRegister} className="makhi-link">
          register
        </button>
      ) : (
        <Link to="/" className="makhi-link">
          sign in
        </Link>
      )}
      <span className="text-[var(--makhi-border)]">|</span>
      <Link to="/privacy" className="makhi-link">
        privacy
      </Link>
      <span className="text-[var(--makhi-border)]">|</span>
      <Link to="/contact-us" className="makhi-link">
        contact us
      </Link>
    </div>
  );
}

export function MakhiSettingsRow({
  title,
  subtitle,
  icon,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="makhi-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          {icon && (
            <div className="w-9 h-9 rounded-lg bg-[var(--makhi-cream)] text-[var(--makhi-brown)] flex items-center justify-center flex-shrink-0">
              {icon}
            </div>
          )}
          <div className="min-w-0">
            <h3 className="font-semibold text-[var(--makhi-text)]">{title}</h3>
            {subtitle && <p className="text-sm text-[var(--makhi-muted)] mt-0.5">{subtitle}</p>}
          </div>
        </div>
        {action}
      </div>
      {children && <div className="mt-3">{children}</div>}
    </div>
  );
}
