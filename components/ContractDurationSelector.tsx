'use client';

import { Clock, Check, Infinity } from 'lucide-react';
import { cn, calculateContractEndDate } from '@/lib/utils';

export interface ContractDurationSelectorProps {
  value: number | string | null | undefined;
  unit: string | null | undefined;
  onChange: (value: number | null, unit: string | null) => void;
  currentEndsAt?: string | null;
  allowUnlimited?: boolean;
  label?: string;
  helperText?: string;
}

const PRESETS = [
  { label: '1 mês', value: 1, unit: 'mes' },
  { label: '3 meses', value: 3, unit: 'mes' },
  { label: '5 meses', value: 5, unit: 'mes' },
  { label: '1 ano', value: 1, unit: 'ano' },
] as const;

export default function ContractDurationSelector({
  value,
  unit,
  onChange,
  currentEndsAt,
  allowUnlimited = true,
  label = 'Tempo de Contrato (Vigência do Acesso)',
  helperText = 'Defina por quanto tempo o acesso do cliente permanecerá ativo. Ao expirar, o acesso será bloqueado automaticamente.',
}: ContractDurationSelectorProps) {
  const numVal = value ? Number(value) : null;
  const activeUnit = unit || 'mes';

  const isUnlimited = !numVal || numVal <= 0;

  const isPresetActive = (pVal: number, pUnit: string) => {
    return numVal === pVal && activeUnit === pUnit;
  };

  const previewEndDate = numVal && numVal > 0 ? calculateContractEndDate(numVal, activeUnit) : null;

  return (
    <div className="p-3.5 bg-gray-50 border border-gray-200 rounded-xl space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <label className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
            <Clock size={14} className="text-blue-600 shrink-0" />
            <span>{label}</span>
          </label>
          {helperText && (
            <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">
              {helperText}
            </p>
          )}
        </div>
      </div>

      {/* Opções Rápidas: 1 mês, 3 meses, 5 meses, 1 ano (+ Sem limite se aplicável) */}
      <div className="flex flex-wrap items-center gap-1.5">
        {PRESETS.map((preset) => {
          const active = isPresetActive(preset.value, preset.unit);
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() => onChange(preset.value, preset.unit)}
              className={cn(
                'px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 border cursor-pointer',
                active
                  ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                  : 'bg-gray-100 text-gray-700 border-gray-200 hover:border-blue-400 hover:text-blue-600'
              )}
            >
              {active && <Check size={12} />}
              <span>{preset.label}</span>
            </button>
          );
        })}

        {allowUnlimited && (
          <button
            type="button"
            onClick={() => onChange(null, null)}
            className={cn(
              'px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1 border cursor-pointer',
              isUnlimited
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                : 'bg-gray-100 text-gray-600 border-gray-200 hover:border-emerald-400 hover:text-emerald-600'
            )}
          >
            <Infinity size={13} />
            <span>Sem limite (Ativo)</span>
          </button>
        )}
      </div>

      {/* Campo Personalizado: Digitar valor + Escolher Dia, Semana, Mês ou Ano */}
      <div className="pt-2 border-t border-gray-200 flex flex-col sm:flex-row sm:items-center gap-2">
        <span className="text-[11px] font-semibold text-gray-600 shrink-0">
          Ou digite um tempo personalizado:
        </span>
        <div className="flex items-center gap-2 flex-1">
          <input
            type="number"
            min={1}
            max={999}
            placeholder="Valor (ex: 15)"
            value={numVal && numVal > 0 ? numVal : ''}
            onChange={(e) => {
              const raw = e.target.value;
              if (!raw) {
                onChange(null, null);
                return;
              }
              const parsed = parseInt(raw, 10);
              if (!isNaN(parsed) && parsed > 0) {
                onChange(parsed, activeUnit);
              }
            }}
            className="w-28 px-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none font-bold text-gray-900"
          />

          <select
            value={activeUnit}
            onChange={(e) => {
              const newUnit = e.target.value;
              onChange(numVal && numVal > 0 ? numVal : 1, newUnit);
            }}
            className="px-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none font-semibold text-gray-900 cursor-pointer"
          >
            <option value="dia">Dia(s)</option>
            <option value="semana">Semana(s)</option>
            <option value="mes">Mês(es)</option>
            <option value="ano">Ano(s)</option>
          </select>
        </div>
      </div>

      {/* Preview da Data de Expiração */}
      <div className="text-[11px] flex items-center justify-between pt-1 text-gray-500">
        {previewEndDate ? (
          <span className="font-semibold text-blue-600">
            Acesso ficará ativo até:{' '}
            <strong>{new Date(previewEndDate).toLocaleDateString('pt-BR')}</strong> (bloqueio automático após esta data)
          </span>
        ) : currentEndsAt ? (
          <span className="font-semibold text-amber-600">
            Vencimento atual registrado: <strong>{new Date(currentEndsAt).toLocaleDateString('pt-BR')}</strong>
          </span>
        ) : (
          <span className="text-emerald-600 font-semibold">
            Acesso ativo por tempo indeterminado (sem bloqueio automático por data).
          </span>
        )}
      </div>
    </div>
  );
}
