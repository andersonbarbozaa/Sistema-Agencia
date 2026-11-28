import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number | string | null | undefined): string {
  if (value === null || value === undefined || isNaN(Number(value))) {
    return 'R$ 0,00';
  }
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(value));
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  try {
    const [year, month, day] = dateStr.split('T')[0].split('-');
    if (year && month && day) {
      return `${day}/${month}/${year}`;
    }
    const date = new Date(dateStr);
    return date.toLocaleDateString('pt-BR');
  } catch {
    return dateStr;
  }
}

export function formatDateTime(dateTimeStr: string | null | undefined): string {
  if (!dateTimeStr) return '-';
  try {
    const date = new Date(dateTimeStr);
    return date.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateTimeStr;
  }
}

export function generateId(prefix: string): string {
  return prefix + '_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
}

export function stripHtmlTags(html: string | null | undefined): string {
  if (!html) return '';
  return String(html)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export type ContractDurationUnit = 'dia' | 'semana' | 'mes' | 'ano';

export function calculateContractEndDate(
  value: number | string | null | undefined,
  unit: ContractDurationUnit | string | null | undefined,
  startDateInput?: string | Date | null
): string | null {
  const numVal = Number(value);
  if (!numVal || isNaN(numVal) || numVal <= 0 || !unit) {
    return null;
  }

  const base = startDateInput ? new Date(startDateInput) : new Date();
  if (isNaN(base.getTime())) return null;

  const end = new Date(base.getTime());
  const normalizedUnit = String(unit).toLowerCase().trim();

  if (normalizedUnit === 'dia' || normalizedUnit === 'dias' || normalizedUnit === 'day' || normalizedUnit === 'days') {
    end.setDate(end.getDate() + numVal);
  } else if (normalizedUnit === 'semana' || normalizedUnit === 'semanas' || normalizedUnit === 'week' || normalizedUnit === 'weeks') {
    end.setDate(end.getDate() + numVal * 7);
  } else if (normalizedUnit === 'mes' || normalizedUnit === 'mês' || normalizedUnit === 'meses' || normalizedUnit === 'month' || normalizedUnit === 'months') {
    end.setMonth(end.getMonth() + numVal);
  } else if (normalizedUnit === 'ano' || normalizedUnit === 'anos' || normalizedUnit === 'year' || normalizedUnit === 'years') {
    end.setFullYear(end.getFullYear() + numVal);
  } else {
    end.setMonth(end.getMonth() + numVal);
  }

  return end.toISOString();
}

export function isContractExpired(contractEndsAt: string | null | undefined): boolean {
  if (!contractEndsAt) return false;
  const endMs = new Date(contractEndsAt).getTime();
  if (isNaN(endMs)) return false;
  return endMs < Date.now();
}

export function formatContractDurationLabel(
  value?: number | string | null,
  unit?: string | null,
  endsAt?: string | null
): string {
  const numVal = Number(value);
  if (!numVal && !endsAt) return 'Sem limite (Ativo)';

  let durationText = '';
  if (numVal > 0 && unit) {
    const u = String(unit).toLowerCase().trim();
    if (u.startsWith('dia')) durationText = `${numVal} ${numVal === 1 ? 'dia' : 'dias'}`;
    else if (u.startsWith('semana')) durationText = `${numVal} ${numVal === 1 ? 'semana' : 'semanas'}`;
    else if (u.startsWith('ano')) durationText = `${numVal} ${numVal === 1 ? 'ano' : 'anos'}`;
    else durationText = `${numVal} ${numVal === 1 ? 'mês' : 'meses'}`;
  }

  if (endsAt) {
    const endMs = new Date(endsAt).getTime();
    if (!isNaN(endMs)) {
      const dateFormatted = new Date(endsAt).toLocaleDateString('pt-BR');
      const diffDays = Math.ceil((endMs - Date.now()) / (1000 * 60 * 60 * 24));
      if (diffDays < 0) {
        return `${durationText ? durationText + ' • ' : ''}Expirado em ${dateFormatted}`;
      }
      return `${durationText ? durationText + ' • ' : ''}Até ${dateFormatted} (${diffDays}d restantes)`;
    }
  }

  return durationText || 'Ativo';
}

