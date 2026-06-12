'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Mic, FileText, Search, TrendingUp, Clock,
  DollarSign, Briefcase, ArrowUpRight, ArrowRight,
  Plus,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { formatCurrency, formatRelativeTime } from '@/lib/utils';

const stats = [
  { label: 'Total Jobs', value: '24', change: '+3 this week', icon: Briefcase, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  { label: 'Revenue', value: '$12,450', change: '+18% this month', icon: DollarSign, color: 'text-green-500', bg: 'bg-green-500/10' },
  { label: 'Pending Invoices', value: '$3,200', change: '4 outstanding', icon: FileText, color: 'text-amber-500', bg: 'bg-amber-500/10' },
  { label: 'Active Quotes', value: '7', change: '3 sent today', icon: TrendingUp, color: 'text-purple-500', bg: 'bg-purple-500/10' },
];

const recentActivity = [
  { id: '1', type: 'quote', title: 'Kitchen rewiring quote sent', client: 'Sarah Chen', time: '2 hours ago', amount: 2400 },
  { id: '2', type: 'invoice', title: 'Panel upgrade invoice paid', client: 'Mike Rodriguez', time: '5 hours ago', amount: 4500 },
  { id: '3', type: 'job', title: 'Bathroom outlet installation', client: 'James Walker', time: '1 day ago', amount: 350 },
  { id: '4', type: 'quote', title: 'EV charger installation quote', client: 'Emily Davis', time: '2 days ago', amount: 1800 },
  { id: '5', type: 'payment', title: 'Payment received', client: 'Robert Kim', time: '3 days ago', amount: 1200 },
];

const quickActions = [
  { label: 'New Estimate', icon: Mic, href: '/estimator', color: 'bg-brand-500 hover:bg-brand-600' },
  { label: 'Search Codes', icon: Search, href: '/code-lookup', color: 'bg-neutral-800 hover:bg-neutral-700 dark:bg-neutral-700 dark:hover:bg-neutral-600' },
  { label: 'New Invoice', icon: FileText, href: '/invoices', color: 'bg-neutral-800 hover:bg-neutral-700 dark:bg-neutral-700 dark:hover:bg-neutral-600' },
];

export default function DashboardPage() {
  const [user, setUser] = useState<{ name: string } | null>(null);

  useEffect(() => {
    const auth = localStorage.getItem('mock-auth');
    if (auth) setUser(JSON.parse(auth));
  }, []);

  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <div className="space-y-6">
      <ScrollAnimate>
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">
            Welcome back, {firstName} 👋
          </h1>
          <p className="text-neutral-500 text-sm mt-1">Here&apos;s what&apos;s happening with your business today.</p>
        </div>
      </ScrollAnimate>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <ScrollAnimate key={i} delay={i * 0.05}>
            <Card className="hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-neutral-500">{stat.label}</p>
                  <p className="text-2xl font-bold text-neutral-900 dark:text-white mt-1">{stat.value}</p>
                  <p className="text-xs text-neutral-400 mt-1">{stat.change}</p>
                </div>
                <div className={`h-10 w-10 rounded-lg ${stat.bg} flex items-center justify-center`}>
                  <stat.icon className={`h-5 w-5 ${stat.color}`} />
                </div>
              </div>
            </Card>
          </ScrollAnimate>
        ))}
      </div>

      <ScrollAnimate delay={0.2}>
        <div className="flex gap-3">
          {quickActions.map((action, i) => (
            <Link key={i} href={action.href}>
              <Button className={`${action.color} text-white`}>
                <action.icon className="h-4 w-4" />
                {action.label}
              </Button>
            </Link>
          ))}
        </div>
      </ScrollAnimate>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ScrollAnimate delay={0.3} className="lg:col-span-2">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-neutral-900 dark:text-white">Recent Activity</h2>
              <Link href="/jobs" className="text-sm text-brand-500 hover:text-brand-600 flex items-center gap-1">
                View All <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="space-y-3">
              {recentActivity.map(item => (
                <div key={item.id} className="flex items-center justify-between py-2 border-b border-neutral-100 dark:border-neutral-800 last:border-0">
                  <div className="flex items-center gap-3">
                    <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${
                      item.type === 'quote' ? 'bg-blue-500/10 text-blue-500' :
                      item.type === 'invoice' ? 'bg-purple-500/10 text-purple-500' :
                      item.type === 'payment' ? 'bg-green-500/10 text-green-500' :
                      'bg-amber-500/10 text-amber-500'
                    }`}>
                      {item.type === 'quote' && <FileText className="h-4 w-4" />}
                      {item.type === 'invoice' && <FileText className="h-4 w-4" />}
                      {item.type === 'payment' && <DollarSign className="h-4 w-4" />}
                      {item.type === 'job' && <Clock className="h-4 w-4" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-neutral-900 dark:text-white">{item.title}</p>
                      <p className="text-xs text-neutral-500">{item.client}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-neutral-900 dark:text-white">{formatCurrency(item.amount)}</p>
                    <p className="text-xs text-neutral-400">{formatRelativeTime(item.time)}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </ScrollAnimate>

        <ScrollAnimate delay={0.4}>
          <Card>
            <h2 className="font-semibold text-neutral-900 dark:text-white mb-4">Quick Stats</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-neutral-500">This Week</span>
                <span className="text-sm font-medium text-neutral-900 dark:text-white">5 jobs</span>
              </div>
              <div className="w-full bg-neutral-100 dark:bg-neutral-800 rounded-full h-2">
                <div className="bg-brand-500 h-2 rounded-full" style={{ width: '70%' }} />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-neutral-500">Conversion Rate</span>
                <span className="text-sm font-medium text-neutral-900 dark:text-white">68%</span>
              </div>
              <div className="w-full bg-neutral-100 dark:bg-neutral-800 rounded-full h-2">
                <div className="bg-green-500 h-2 rounded-full" style={{ width: '68%' }} />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-neutral-500">Avg. Quote Value</span>
                <span className="text-sm font-medium text-neutral-900 dark:text-white">$1,850</span>
              </div>
              <div className="w-full bg-neutral-100 dark:bg-neutral-800 rounded-full h-2">
                <div className="bg-purple-500 h-2 rounded-full" style={{ width: '55%' }} />
              </div>
            </div>
          </Card>
        </ScrollAnimate>
      </div>
    </div>
  );
}
