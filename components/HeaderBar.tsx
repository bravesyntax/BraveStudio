'use client';

import React, { useState } from 'react';
import { Volume2, Loader2, Sparkles, Menu, X } from 'lucide-react';

export type StudioStep = 1 | 2 | 3 | 4;
export type AppViewMode = 'home' | 'studio';

interface HeaderBarProps {
  viewMode: AppViewMode;
  activeStep: StudioStep;
  isGeneratingAudio: boolean;
  onGoHome: () => void;
  onSelectStep: (step: StudioStep) => void;
  onQuickGenerateAudio: () => void;
}

export function HeaderBar({
  viewMode,
  activeStep,
  isGeneratingAudio,
  onGoHome,
  onSelectStep,
  onQuickGenerateAudio,
}: HeaderBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const studioNavItems: { step: StudioStep; label: string }[] = [
    { step: 1, label: '01 Topic' },
    { step: 2, label: '02 Script' },
    { step: 3, label: '03 Audio' },
    { step: 4, label: '04 Video' },
  ];

  const homeAnchorItems = [
    { href: '#features', label: 'Features' },
    { href: '#workflow', label: 'Workflow' },
    { href: '#templates', label: 'Templates' },
    { href: '#voices', label: 'Voices' },
    { href: '#faq', label: 'FAQ' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            onGoHome();
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 transition-colors hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
        >
          BraveStudio
        </button>

        {/* Zone 2: Single-line Desktop Navigation Links */}
        {viewMode === 'home' ? (
          <nav
            aria-label="Home sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            {homeAnchorItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 hover:underline underline-offset-4"
              >
                {item.label}
              </a>
            ))}
          </nav>
        ) : (
          <nav
            aria-label="Studio workflow steps"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            <button
              type="button"
              onClick={onGoHome}
              className="whitespace-nowrap shrink-0 text-slate-600 transition-colors hover:text-slate-900 hover:underline underline-offset-4"
            >
              Home
            </button>
            {studioNavItems.map((item) => {
              const active = activeStep === item.step;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => onSelectStep(item.step)}
                  className={`whitespace-nowrap shrink-0 transition-colors underline-offset-4 ${
                    active
                      ? 'font-semibold text-teal-700 underline'
                      : 'text-slate-600 hover:text-slate-900 hover:underline'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}

        {/* Zone 3: Single Primary Action + Mobile Menu Toggle (< md) */}
        <div className="flex items-center gap-2 shrink-0">
          {viewMode === 'home' ? (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onSelectStep(1);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Open Studio</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onQuickGenerateAudio();
              }}
              disabled={isGeneratingAudio}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            >
              {isGeneratingAudio ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isGeneratingAudio ? 'Synthesizing...' : 'Generate Audio'}</span>
            </button>
          )}

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex md:hidden items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-900"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-slate-200 bg-white px-4 py-3"
        >
          {viewMode === 'home' ? (
            <div className="flex flex-col space-y-1">
              {homeAnchorItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-teal-700"
                >
                  {item.label}
                </a>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSelectStep(1);
                }}
                className="mt-2 rounded-lg bg-teal-600 px-3 py-2 text-left text-sm font-semibold text-white"
              >
                Open Studio
              </button>
            </div>
          ) : (
            <div className="flex flex-col space-y-1">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onGoHome();
                }}
                className="rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              >
                Home Overview
              </button>
              {studioNavItems.map((item) => {
                const active = activeStep === item.step;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onSelectStep(item.step);
                    }}
                    className={`rounded-lg px-3 py-2 text-left text-sm font-medium ${
                      active
                        ? 'bg-teal-50 font-semibold text-teal-700'
                        : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
