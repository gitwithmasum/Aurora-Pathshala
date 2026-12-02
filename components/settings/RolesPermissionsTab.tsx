'use client';

import React, { useState } from 'react';
import { ShieldCheck, Lock, RotateCcw, CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  RoleConfig,
  AdminRoleKey,
  PermissionKey,
  PERMISSION_DEFINITIONS,
  DEFAULT_ROLES,
} from './admin-store';

interface RolesPermissionsTabProps {
  roles: RoleConfig[];
  onUpdateRoles: (nextRoles: RoleConfig[], logDetail: string) => void;
}

export const RolesPermissionsTab: React.FC<RolesPermissionsTabProps> = ({
  roles,
  onUpdateRoles,
}) => {
  const [selectedRoleKey, setSelectedRoleKey] = useState<AdminRoleKey>('principal');
  const activeRole = roles.find((r) => r.key === selectedRoleKey) || roles[0];

  const enabledCount = Object.values(activeRole.permissions).filter(Boolean).length;
  const totalCount = PERMISSION_DEFINITIONS.length;

  const handleTogglePermission = (permKey: PermissionKey) => {
    if (activeRole.locked) return;
    const permDef = PERMISSION_DEFINITIONS.find((p) => p.key === permKey);
    const nextValue = !activeRole.permissions[permKey];
    const nextRoles = roles.map((r) =>
      r.key === activeRole.key
        ? { ...r, permissions: { ...r.permissions, [permKey]: nextValue } }
        : r
    );
    onUpdateRoles(
      nextRoles,
      `${nextValue ? 'Enabled' : 'Revoked'} "${permDef?.label || permKey}" for ${activeRole.label}.`
    );
  };

  const handleResetDefaults = () => {
    onUpdateRoles(DEFAULT_ROLES, 'Reset all role permissions to institutional defaults.');
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start animate-fade-in">
      {/* Left: Role Selector Column (4 cols) */}
      <div className="xl:col-span-4 glass-panel rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-violet-500/15 border border-violet-400/30 flex items-center justify-center text-violet-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-[var(--text-main)]">Staff Roles</h3>
              <p className="text-[10.5px] text-[var(--text-muted)]">Select a role to configure access</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetDefaults}
            className="p-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-violet-400 hover:border-violet-400/50 transition-all"
            title="Reset all roles to default permissions"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-2 max-h-[420px] overflow-y-auto ios-scroll pr-1.5">
          {roles.map((role) => {
            const count = Object.values(role.permissions).filter(Boolean).length;
            const isSelected = role.key === activeRole.key;
            return (
              <button
                key={role.key}
                type="button"
                onClick={() => setSelectedRoleKey(role.key)}
                className={`w-full p-3 rounded-2xl border text-left transition-all flex items-center justify-between gap-2 ${
                  isSelected
                    ? 'border-violet-400/70 bg-violet-500/10 shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-violet-400/40'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-xs font-black ${isSelected ? role.accentClass : 'text-[var(--text-main)]'}`}>
                      {role.label}
                    </span>
                    {role.locked && <Lock className="w-3 h-3 text-emerald-400" />}
                  </div>
                  <p className="text-[10px] text-[var(--text-muted)] truncate mt-0.5">{role.subtitle}</p>
                </div>

                <span
                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
                    isSelected
                      ? 'bg-violet-500/20 text-violet-300'
                      : 'bg-black/5 dark:bg-white/5 text-[var(--text-muted)]'
                  }`}
                >
                  {count}/{totalCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Granular Permission Toggles (8 cols) */}
      <div className="xl:col-span-8 glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
          <div>
            <div className="flex items-center gap-2">
              <h3 className={`font-black text-base ${activeRole.accentClass}`}>
                {activeRole.label} Permissions
              </h3>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                {enabledCount} of {totalCount} Enabled
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">{activeRole.subtitle}</p>
          </div>

          {activeRole.locked && (
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 self-start sm:self-center">
              <Lock className="w-3 h-3" />
              <span>Full System Authority (Locked)</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[460px] overflow-y-auto ios-scroll pr-1.5">
          {PERMISSION_DEFINITIONS.map((perm) => {
            const isEnabled = activeRole.permissions[perm.key];
            const isDanger = perm.tone === 'danger';
            return (
              <div
                key={perm.key}
                className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                  isEnabled
                    ? isDanger
                      ? 'border-rose-500/40 bg-rose-500/5'
                      : 'border-emerald-500/35 bg-emerald-500/5'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-card)]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {isDanger ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />
                    ) : (
                      <CheckCircle2
                        className={`w-3.5 h-3.5 flex-shrink-0 ${
                          isEnabled ? 'text-emerald-400' : 'text-[var(--text-muted)] opacity-50'
                        }`}
                      />
                    )}
                    <h4
                      className={`text-xs font-bold truncate ${
                        isDanger ? 'text-rose-400' : 'text-[var(--text-main)]'
                      }`}
                    >
                      {perm.label}
                    </h4>
                  </div>
                  <p className="text-[10.5px] text-[var(--text-muted)] mt-1 leading-relaxed">
                    {perm.description}
                  </p>
                </div>

                {/* iOS Tactile Toggle Switch */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={isEnabled}
                  disabled={activeRole.locked}
                  onClick={() => handleTogglePermission(perm.key)}
                  className={`relative inline-flex h-6 w-11 flex-shrink-0 rounded-full transition-colors duration-200 focus:outline-none ${
                    activeRole.locked ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer'
                  } ${
                    isEnabled
                      ? isDanger
                        ? 'bg-rose-500'
                        : 'bg-emerald-500'
                      : 'bg-slate-500/35'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform duration-200 mt-0.5 ${
                      isEnabled ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
