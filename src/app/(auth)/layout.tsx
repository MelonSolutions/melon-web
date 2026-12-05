import React from 'react';
import { Metadata } from 'next';
import Image from 'next/image';
import { DynamicTestimonials } from '@/components/auth/DynamicTestimonials';
import { ClientMarquee } from '@/components/auth/ClientMarquee';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

export const metadata: Metadata = {
  title: 'Authentication | Melon',
  description: 'Sign in to unlock geospatial intelligence for emerging markets'
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex">
      <div className="relative w-full lg:w-1/2 flex items-center justify-center bg-surface px-8 pt-20 pb-8 sm:p-8">
        <ThemeToggle className="absolute top-4 right-4 w-56" />
        <div className="w-full max-w-md">
          {children}
        </div>
      </div>

      <div
        className="hidden lg:flex lg:w-1/2 relative bg-cover bg-center"
        style={{
          backgroundImage: 'url(/images/signup.jpg)',
        }}
      >
        {/* Fixed colour, not a theme token: gray-900 turns light in dark mode */}
        <div className="absolute inset-0 bg-[#111827]/65"></div>

        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <div>
            <Image
              src="/images/melon-logo-white.png"
              alt="Melon"
              width={100}
              height={28}
              className="mb-8"
              priority
            />
          </div>

          <div className="text-white max-w-lg">
            <h1 className="text-4xl text-white font-semibold mb-10 leading-tight">
              Transform Data into Measurable Impact
            </h1>

            <DynamicTestimonials />
          </div>

          {/* Stays white in dark mode: the client logos are images with white backgrounds */}
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-6 mt-12 shadow-xl border border-white/20 w-full max-w-lg overflow-hidden">
            <p className="text-[#6b7280] text-xs uppercase tracking-[0.2em] mb-4 font-bold">
              LEADING CLIENTS
            </p>
            <ClientMarquee />
          </div>
        </div>
      </div>
    </div>
  );
}
