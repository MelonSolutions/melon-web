/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import Link from 'next/link';
import { SUPPORT_EMAIL } from '@/lib/contact';
import { 
  ArrowLeft,
  CheckCircle,
  Play,
  FileText,
  BarChart3,
  Users,
  Target,
  Clock,
  ExternalLink,
  ChevronRight
} from 'lucide-react';

export default function GettingStartedPage() {
  const steps = [
    {
      id: 1,
      title: 'Complete Your Profile',
      description: 'Set up your account with organization details and preferences',
      timeEstimate: '5 minutes',
      icon: Users,
      completed: false,
      actions: [
        { label: 'Edit Profile', href: '/profile' },
        { label: 'Organization Settings', href: '/settings' }
      ]
    },
    {
      id: 2,
      title: 'Create Your First Project',
      description: 'Add a project to your portfolio to start tracking impact',
      timeEstimate: '10 minutes',
      icon: Target,
      completed: false,
      actions: [
        { label: 'Create Project', href: '/portfolio/create' }
      ]
    },
    {
      id: 3,
      title: 'Set Up Impact Metrics',
      description: 'Define key performance indicators to measure your success',
      timeEstimate: '15 minutes',
      icon: BarChart3,
      completed: false,
      actions: [
        { label: 'Create Metric', href: '/impact-metrics/create' }
      ]
    },
    {
      id: 4,
      title: 'Build Your First Report',
      description: 'Create data collection forms to gather information',
      timeEstimate: '20 minutes',
      icon: FileText,
      completed: false,
      actions: [
        { label: 'Create Report', href: '/reports/create' }
      ]
    }
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <Link 
          href="/help"
          className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 mb-4 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Help Center
        </Link>
        
        <div className="bg-surface border border-gray-200 rounded-lg p-5 sm:p-8">
          <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900 mb-4">
            Welcome to Melon
          </h1>
          <p className="text-lg text-gray-600 mb-6">
            Get started with impact measurement in just a few steps. We&rsquo;ll guide you through 
            setting up your first project, creating metrics, and collecting data.
          </p>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Clock className="w-4 h-4" />
              <span>45 minutes to complete</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Users className="w-4 h-4" />
              <span>No technical skills required</span>
            </div>
          </div>
        </div>
      </div>

      {/* Setup Steps */}
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold text-gray-900">Setup Steps</h2>
        
        {steps.map((step, index) => (
          <div key={step.id} className="bg-surface rounded-lg border border-gray-200 p-6">
            <div className="flex items-start gap-4">
              <div className={`p-3 rounded-lg ${step.completed ? 'bg-green-100' : 'bg-gray-100'}`}>
                {step.completed ? (
                  <CheckCircle className="w-6 h-6 text-green-600" />
                ) : (
                  <step.icon className="w-6 h-6 text-gray-600" />
                )}
              </div>
              
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-lg font-medium text-gray-900">
                    Step {step.id}: {step.title}
                  </h3>
                  {step.completed && (
                    <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">
                      Completed
                    </span>
                  )}
                </div>
                
                <p className="text-gray-600 mb-4">{step.description}</p>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Clock className="w-4 h-4" />
                    <span>{step.timeEstimate}</span>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    {step.actions.map((action, actionIndex) => (
                      <Link
                        key={actionIndex}
                        href={action.href}
                        className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                          actionIndex === 0
                            ? 'bg-primary text-white hover:bg-blue-600'
                            : 'text-primary hover:text-blue-600'
                        }`}
                      >
                        {action.label}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Need Help */}
      <div className="bg-gray-50 rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-2">Need Help Getting Started?</h3>
        <p className="text-gray-600 mb-4">
          Email the Melon team and we&rsquo;ll help you get set up.
        </p>
        <a
          href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Help getting started')}`}
          className="inline-flex px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-hover transition-colors"
        >
          Email support
        </a>
      </div>
    </div>
  );
}