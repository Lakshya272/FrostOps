"use client";

import React, { useState } from "react";
import { Building2, CheckCircle2, RotateCcw, Save, X } from "lucide-react";
import { resetIcpConfig, updateIcpConfig } from "@/lib/api";
import type { ICPConfig } from "@/lib/types";

interface WorkspaceConfigDrawerProps {
  open: boolean;
  activeConfig: ICPConfig;
  onClose: () => void;
  onConfigSaved: (cfg: ICPConfig) => void;
}

const INDUSTRY_PRESETS: Array<{
  label: string;
  patch: (base: ICPConfig) => ICPConfig;
}> = [
  {
    label: "Cloud & AI Consultancy",
    patch: (base) => ({
      ...base,
      persona: {
        ...base.persona,
        company_name: "Enterprise Cloud & AI Consultancy",
        target_icp_label: "$1B+ Public Enterprises",
        min_icp_revenue_billions: 1.0,
      },
      plays: {
        ...base.plays,
        legacy_modernization: {
          name: "Legacy Modernization — Fixed-Bid Migration PoV",
          short_label: "Legacy Mod",
          pitch_focus:
            "fixed-bid automated legacy, mainframe, and ERP modernization",
        },
        cloud_ai_cosell: {
          name: "Cloud & Generative AI Co-Sell",
          short_label: "Cloud & AI",
          pitch_focus:
            "joint Google Cloud, Vertex AI, and enterprise generative AI delivery",
        },
        enterprise_automation: {
          name: "Full Enterprise Automation (Custom Enterprise AI)",
          short_label: "Enterprise AI",
          pitch_focus: "fixed-bid production enterprise AI automation",
        },
      },
    }),
  },
  {
    label: "Zero-Trust Cybersecurity",
    patch: (base) => ({
      ...base,
      persona: {
        ...base.persona,
        company_name: "Aegis Zero-Trust Security",
        target_icp_label: "$500M+ Regulated Enterprises",
        min_icp_revenue_billions: 0.5,
      },
      plays: {
        ...base.plays,
        legacy_modernization: {
          name: "Legacy IAM & Perimeter Modernization",
          short_label: "IAM Mod",
          pitch_focus:
            "replacing legacy on-prem identity and perimeter stacks with Zero-Trust access",
        },
        cloud_ai_cosell: {
          name: "Multi-Cloud AI Posture & Guardrails",
          short_label: "Cloud Posture",
          pitch_focus:
            "securing enterprise cloud workloads, BigQuery/Vertex AI pipelines, and LLM data boundaries",
        },
        enterprise_automation: {
          name: "Autonomous SOC & Threat Automation",
          short_label: "Auto-SOC",
          pitch_focus:
            "automated alert triage and incident response for lean enterprise security teams",
        },
      },
    }),
  },
  {
    label: "FinTech & Data Infra",
    patch: (base) => ({
      ...base,
      persona: {
        ...base.persona,
        company_name: "Meridian Real-Time Data Cloud",
        target_icp_label: "$1B+ Retail & Banking Leaders",
        min_icp_revenue_billions: 1.0,
      },
      plays: {
        ...base.plays,
        legacy_modernization: {
          name: "Core ERP & Batch Warehouse Offload",
          short_label: "Data Offload",
          pitch_focus:
            "offloading legacy mainframe/SAP batch pipelines into real-time streaming analytics",
        },
        cloud_ai_cosell: {
          name: "Peak-Season Real-Time Analytics & AI",
          short_label: "Real-Time AI",
          pitch_focus:
            "low-latency cloud analytics and demand forecasting for peak holiday retail traffic",
        },
        enterprise_automation: {
          name: "Automated FinOps & Risk Intelligence",
          short_label: "FinOps AI",
          pitch_focus:
            "production AI workflows for automated reconciliation, margin, and risk ops",
        },
      },
    }),
  },
];

export function WorkspaceConfigDrawer({
  open,
  activeConfig,
  onClose,
  onConfigSaved,
}: WorkspaceConfigDrawerProps) {
  const [draft, setDraft] = useState<ICPConfig>(activeConfig);
  const [prevOpen, setPrevOpen] = useState(open);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setDraft(activeConfig);
      setBanner(null);
      setError(null);
    }
  }

  if (!open) return null;

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setBanner(null);
    try {
      const saved = await updateIcpConfig(draft);
      if (typeof window !== "undefined") {
        window.localStorage.setItem("frostops_icp_config", JSON.stringify(saved));
      }
      onConfigSaved(saved);
      setBanner(
        `Saved live for "${saved.persona.company_name}". Next account run will immediately use these plays, ICP floor, and guardrails.`
      );
    } catch {
      // Graceful browser-local fallback if connected to a read-only demo backend
      if (typeof window !== "undefined") {
        window.localStorage.setItem("frostops_icp_config", JSON.stringify(draft));
      }
      onConfigSaved(draft);
      setBanner(
        `Applied "${draft.persona.company_name}" locally in this browser session (connect local backend for SQLite persistence).`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    setError(null);
    setBanner(null);
    try {
      const fresh = await resetIcpConfig();
      if (typeof window !== "undefined") {
        window.localStorage.removeItem("frostops_icp_config");
      }
      setDraft(fresh);
      onConfigSaved(fresh);
      setBanner("Reset to config/icp_config.yaml defaults.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed.");
    } finally {
      setResetting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#141413]/35 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-xl flex-col border-l border-[#E6E5E0] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E6E5E0] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E6E5E0] bg-[#FAFAF8]">
              <Building2 className="h-4 w-4 text-[#141413]" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#141413]">
                Workspace ICP &amp; Playbook Setup
              </h2>
              <p className="text-[11px] text-[#5C5B57]">
                Customize FrostOps for any B2B business — synced live with{" "}
                <code className="font-mono">config/icp_config.yaml</code>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ICP Setup"
            className="rounded-md border border-[#E6E5E0] p-1.5 text-[#5C5B57] hover:bg-[#F4F3EE]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {/* One-Click Industry Presets */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#82807A]">
              Quick Industry Presets (1-Click Swap)
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {INDUSTRY_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setDraft(preset.patch(draft));
                    setBanner(null);
                  }}
                  className="rounded-full border border-[#E6E5E0] bg-[#FAFAF8] px-3 py-1 text-[11px] font-medium text-[#141413] transition-colors hover:border-[#141413]/40 hover:bg-[#F0EFEA]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* 1. Business Persona & ICP */}
          <div className="space-y-3 rounded-lg border border-[#E6E5E0] bg-[#FAFAF8] p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#82807A]">
              1. Your Business &amp; Target ICP
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-[11px] font-medium text-[#3F3E3B]">
                  Your Company / Persona Name
                </span>
                <input
                  type="text"
                  value={draft.persona.company_name}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      persona: { ...draft.persona, company_name: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-md border border-[#E6E5E0] bg-white px-2.5 py-1.5 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-medium text-[#3F3E3B]">
                  Target ICP Label
                </span>
                <input
                  type="text"
                  value={draft.persona.target_icp_label}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      persona: {
                        ...draft.persona,
                        target_icp_label: e.target.value,
                      },
                    })
                  }
                  className="mt-1 w-full rounded-md border border-[#E6E5E0] bg-white px-2.5 py-1.5 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-[11px] font-medium text-[#3F3E3B]">
                  Min ICP Annual Revenue ($ Billions)
                </span>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={draft.persona.min_icp_revenue_billions}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      persona: {
                        ...draft.persona,
                        min_icp_revenue_billions: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="mt-1 w-full rounded-md border border-[#E6E5E0] bg-white px-2.5 py-1.5 font-mono text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-medium text-[#3F3E3B]">
                  Max AE Opener Length (Chars)
                </span>
                <input
                  type="number"
                  min="120"
                  max="500"
                  value={draft.guardrails.max_opener_chars}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      guardrails: {
                        ...draft.guardrails,
                        max_opener_chars: Number(e.target.value) || 260,
                      },
                    })
                  }
                  className="mt-1 w-full rounded-md border border-[#E6E5E0] bg-white px-2.5 py-1.5 font-mono text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
                />
              </label>
            </div>
          </div>

          {/* 2. Commercial Plays */}
          <div className="space-y-3 rounded-lg border border-[#E6E5E0] bg-[#FAFAF8] p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#82807A]">
              2. Commercial Plays (Drives Routing &amp; AI Opener Pitch)
            </div>

            {(
              [
                ["legacy_modernization", "Play 1 · Legacy / Migration Track"],
                ["cloud_ai_cosell", "Play 2 · Cloud & AI Track"],
                ["enterprise_automation", "Play 3 · Enterprise Automation Track"],
              ] as const
            ).map(([key, heading]) => (
              <div
                key={key}
                className="space-y-2 rounded-md border border-[#ECEBE6] bg-white p-3"
              >
                <div className="text-[11px] font-semibold text-[#141413]">
                  {heading}
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    value={draft.plays[key].name}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        plays: {
                          ...draft.plays,
                          [key]: { ...draft.plays[key], name: e.target.value },
                        },
                      })
                    }
                    placeholder="Play display name"
                    className="sm:col-span-2 rounded-md border border-[#E6E5E0] px-2 py-1 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={draft.plays[key].short_label}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        plays: {
                          ...draft.plays,
                          [key]: {
                            ...draft.plays[key],
                            short_label: e.target.value,
                          },
                        },
                      })
                    }
                    placeholder="Short badge"
                    className="rounded-md border border-[#E6E5E0] px-2 py-1 font-mono text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
                  />
                </div>
                <input
                  type="text"
                  value={draft.plays[key].pitch_focus}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      plays: {
                        ...draft.plays,
                        [key]: {
                          ...draft.plays[key],
                          pitch_focus: e.target.value,
                        },
                      },
                    })
                  }
                  placeholder="Exact pitch focus injected into Stage 2 AE opener prompt"
                  className="w-full rounded-md border border-[#E6E5E0] px-2 py-1 text-[11px] text-[#5C5B57] focus:border-[#141413] focus:outline-none"
                />
              </div>
            ))}
          </div>

          {/* 3. Fast-Gate Rules */}
          <div className="space-y-3 rounded-lg border border-[#E6E5E0] bg-[#FAFAF8] p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#82807A]">
              3. Non-ICP Fast Gate ($0 Disqualification Rules)
            </div>
            <label className="block">
              <span className="text-[11px] font-medium text-[#3F3E3B]">
                Blocked Free Email Domains (comma-separated)
              </span>
              <input
                type="text"
                value={draft.fast_gate.blocked_email_domains.join(", ")}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    fast_gate: {
                      ...draft.fast_gate,
                      blocked_email_domains: e.target.value
                        .split(",")
                        .map((s) => s.trim().toLowerCase())
                        .filter(Boolean),
                    },
                  })
                }
                className="mt-1 w-full rounded-md border border-[#E6E5E0] bg-white px-2.5 py-1.5 font-mono text-[11px] text-[#141413] focus:border-[#141413] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-[#3F3E3B]">
                Blocked Non-Buyer Title Keywords (comma-separated)
              </span>
              <input
                type="text"
                value={draft.fast_gate.blocked_title_keywords.join(", ")}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    fast_gate: {
                      ...draft.fast_gate,
                      blocked_title_keywords: e.target.value
                        .split(",")
                        .map((s) => s.trim().toLowerCase())
                        .filter(Boolean),
                    },
                  })
                }
                className="mt-1 w-full rounded-md border border-[#E6E5E0] bg-white px-2.5 py-1.5 font-mono text-[11px] text-[#141413] focus:border-[#141413] focus:outline-none"
              />
            </label>
          </div>

          {error && (
            <div className="rounded-md border border-[#F1CDD2] bg-[#FDF0F2] px-3 py-2 text-xs text-[#8C2D3A]">
              {error}
            </div>
          )}

          {banner && (
            <div className="flex items-start gap-2 rounded-md border border-[#C7E6D1] bg-[#EAF5EE] px-3 py-2 text-xs text-[#165B33]">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{banner}</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-2 border-t border-[#E6E5E0] bg-[#FAFAF8] px-5 py-3">
          <button
            type="button"
            onClick={handleReset}
            disabled={resetting || saving}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E6E5E0] bg-white px-3 py-1.5 text-xs font-medium text-[#5C5B57] hover:bg-[#F4F3EE] disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{resetting ? "Resetting..." : "Reset to YAML"}</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#141413] bg-[#141413] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#2B2B29] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? "Saving..." : "Save Workspace Config"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
