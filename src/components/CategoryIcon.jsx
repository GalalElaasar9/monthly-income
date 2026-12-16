import React from 'react';
import {
  Briefcase,
  Laptop,
  Store,
  TrendingUp,
  Award,
  Building,
  Building2,
  GraduationCap,
  Users,
  CircleDollarSign,
  Wallet,
  Landmark,
  Smartphone,
  CreditCard,
  PiggyBank,
  Scale,
  HelpCircle
} from 'lucide-react';

const iconMap = {
  Briefcase,
  Laptop,
  Store,
  TrendingUp,
  Award,
  Building,
  Building2,
  GraduationCap,
  Users,
  CircleDollarSign,
  Wallet,
  Landmark,
  Smartphone,
  CreditCard,
  PiggyBank,
  Scale,
};

export default function CategoryIcon({ name, className = 'w-4 h-4' }) {
  const IconComponent = iconMap[name] || HelpCircle;
  return <IconComponent className={className} />;
}
