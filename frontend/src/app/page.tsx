"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AccountQueue } from "@/components/AccountQueue";
import { ActionTelemetryRail } from "@/components/ActionTelemetryRail";
import { AutomationBar } from "@/components/AutomationBar";
import { CommercialBrief } from "@/components/CommercialBrief";
import { HowItWorksModal } from "@/components/HowItWorksModal";
import { PolicyDrawer } from "@/components/PolicyDrawer";
import { TopBar } from "@/components/TopBar";
import { TriggerPanel } from "@/components/TriggerPanel";
import { WorkspaceConfigDrawer } from "@/components/WorkspaceConfigDrawer";
import {
  analyzeAccount,
  analyzeBatchCsv,
  analyzeBatchJson,
  fetchAutomationStatus,
  fetchHealth,
  fetchIcpConfig,
  fetchPolicy,
  fetchRuns,
  notifySlack,
  pollWatcherNow,
  resyncHubspot,
  seedDemo,
  sendInboundWebhook,
  toggleWatcher,
  type AnalyzePayload,
  type BatchAccountInput,
  type InboundWebhookInput,
} from "@/lib/api";
import type {
  AccountRunResult,
  AggregateMetrics,
  AutomationStatusResponse,
  HealthResponse,
  ICPConfig,
  PolicyApplyResponse,
  RoutingPolicy,
} from "@/lib/types";

const DEFAULT_POLICY: RoutingPolicy = {
  tier1_cutoff: 82,
  tier2_cutoff: 55,
  weight_revenue: 25,
  weight_legacy_debt: 25,
  weight_gcp_ai: 25,
  weight_exec_trigger: 25,
};

const DEFAULT_ICP_CONFIG: ICPConfig = {
  persona: {
    company_name: "Enterprise Cloud & AI Consultancy",
    target_icp_label: "$1B+ Public Enterprises",
    min_icp_revenue_billions: 1.0,
    nurture_opener:
      "Thank you for your interest. We have added you to our public enterprise cloud and AI engineering resource library.",
  },
  llm: {
    primary_model: "gemini-3.5-flash-lite",
    fallback_models: ["gemini-3.1-flash-lite", "gemini-3.8-flash"],
    temperature: 0.15,
    http_timeout_ms: 15000,
    failover_cooldown_seconds: 180,
    input_price_per_million_usd: 0.1,
    output_price_per_million_usd: 0.4,
  },
  routing_defaults: {
    tier1_cutoff: 82,
    tier2_cutoff: 55,
    weights: {
      revenue_icp: 25,
      legacy_debt: 25,
      gcp_ai: 25,
      buying_trigger: 25,
    },
    pillar_labels: {
      revenue_icp: "Revenue ICP Fit",
      legacy_debt: "Legacy Modernization",
      gcp_ai: "Cloud & Enterprise AI",
      buying_trigger: "Buying Window / Exec",
    },
    tiers: {
      tier1_name: "Tier 1 (Priority)",
      tier1_queue: "Enterprise AE + Solutions Architect",
      tier2_name: "Tier 2 (Warm)",
      tier2_queue: "SDR Outbound Sequence",
      tier3_name: "Tier 3 (Nurture / Disqualified)",
      tier3_queue: "Automated Marketing Nurture",
    },
  },
  fast_gate: {
    blocked_email_domains: [
      "gmail.com",
      "yahoo.com",
      "outlook.com",
      "hotmail.com",
      "icloud.com",
    ],
    blocked_tld_suffixes: [".edu"],
    blocked_title_keywords: ["student", "intern", "freelancer", "bootcamp"],
  },
  collectors: {
    timeout_seconds: 12.0,
    max_results_per_query: 6,
    tavily_queries: [
      {
        bucket: "exec_trigger",
        primary: '{subject} CTO CIO "Chief AI Officer" AI strategy executive',
        time_range: "year",
      },
    ],
  },
  plays: {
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
    nurture: {
      name: "Auto-Disqualify / Nurture",
      short_label: "Nurture",
      pitch_focus: "self-serve nurture resources",
    },
  },
  guardrails: {
    freshness_days: {
      exec_trigger: 365,
      ai_initiative: 730,
      infrastructure: 1825,
    },
    max_opener_chars: 260,
    banned_buzzwords: ["synergy", "leverage", "delve", "seamless"],
    forbidden_topics: {
      when_legacy_absent: [],
      when_gcp_absent: [],
    },
  },
};

export default function SignalOpsWorkspace() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [runs, setRuns] = useState<AccountRunResult[]>([]);
  const [metrics, setMetrics] = useState<AggregateMetrics | null>(null);
  const [policy, setPolicy] = useState<RoutingPolicy>(DEFAULT_POLICY);
  const [icpConfig, setIcpConfig] = useState<ICPConfig>(DEFAULT_ICP_CONFIG);
  const [automationStatus, setAutomationStatus] =
    useState<AutomationStatusResponse | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [running, setRunning] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [resyncing, setResyncing] = useState(false);
  const [sendingSlack, setSendingSlack] = useState(false);
  const [pollingNow, setPollingNow] = useState(false);
  const [togglingWatcher, setTogglingWatcher] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const [policyDrawerOpen, setPolicyDrawerOpen] = useState(false);
  const [workspaceConfigOpen, setWorkspaceConfigOpen] = useState(false);
  const [simulatorOpen, setSimulatorOpen] = useState(false);

  const stepTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startStepProgress = () => {
    setActiveStepIndex(0);
    if (stepTimerRef.current) clearInterval(stepTimerRef.current);
    stepTimerRef.current = setInterval(() => {
      setActiveStepIndex((prev) => (prev < 3 ? prev + 1 : prev));
    }, 1800);
  };

  const stopStepProgress = () => {
    if (stepTimerRef.current) {
      clearInterval(stepTimerRef.current);
      stepTimerRef.current = null;
    }
    setActiveStepIndex(4);
  };

  const refreshData = useCallback(async (preferredId?: string) => {
    try {
      const [runsRes, autoRes, polRes, icpRes] = await Promise.all([
        fetchRuns(50),
        fetchAutomationStatus().catch(() => null),
        fetchPolicy().catch(() => null),
        fetchIcpConfig().catch(() => null),
      ]);
      setRuns(runsRes.runs);
      setMetrics(runsRes.metrics);
      if (autoRes) setAutomationStatus(autoRes);
      if (polRes) setPolicy(polRes);
      if (icpRes) {
        setIcpConfig(icpRes);
      } else if (typeof window !== "undefined") {
        const stored = window.localStorage.getItem("frostops_icp_config");
        if (stored) {
          try {
            setIcpConfig(JSON.parse(stored) as ICPConfig);
          } catch {
            // ignore malformed localStorage
          }
        }
      }
      setSelectedId((prev) => {
        if (preferredId && runsRes.runs.some((r) => r.id === preferredId)) {
          return preferredId;
        }
        if (prev && runsRes.runs.some((r) => r.id === prev)) {
          return prev;
        }
        return runsRes.runs[0]?.id ?? null;
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to load account runs."
      );
    }
  }, []);

  useEffect(() => {
    void fetchHealth()
      .then(setHealth)
      .catch(() => {
        // Ignore initial health network hiccup
      });
    const initTimer = setTimeout(() => {
      void refreshData();
    }, 0);

    // Refresh automation status periodically so live HubSpot Auto-Watcher events appear hands-off
    const autoTimer = setInterval(() => {
      void fetchAutomationStatus()
        .then(setAutomationStatus)
        .catch(() => {});
    }, 15000);

    return () => {
      clearTimeout(initTimer);
      clearInterval(autoTimer);
      if (stepTimerRef.current) clearInterval(stepTimerRef.current);
    };
  }, [refreshData]);

  const handleToggleWatcher = async () => {
    setTogglingWatcher(true);
    try {
      const next = !(automationStatus?.enabled ?? true);
      const updated = await toggleWatcher(next);
      setAutomationStatus(updated);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to toggle Auto-Watcher."
      );
    } finally {
      setTogglingWatcher(false);
    }
  };

  const handlePollNow = async () => {
    setPollingNow(true);
    setErrorMessage(null);
    try {
      const res = await pollWatcherNow();
      setAutomationStatus(res.status);
      if (res.processed_count > 0) {
        await refreshData();
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Manual HubSpot poll failed."
      );
    } finally {
      setPollingNow(false);
    }
  };

  const handleRunSingle = async (payload: AnalyzePayload) => {
    setErrorMessage(null);
    setRunning(true);
    startStepProgress();
    try {
      const result = await analyzeAccount(payload);
      await refreshData(result.id);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Account enrichment failed."
      );
    } finally {
      stopStepProgress();
      setRunning(false);
    }
  };

  const handleRunInboundWebhook = async (payload: InboundWebhookInput) => {
    setErrorMessage(null);
    setRunning(true);
    startStepProgress();
    try {
      const result = await sendInboundWebhook(payload);
      await refreshData(result.id);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Inbound webhook failed."
      );
    } finally {
      stopStepProgress();
      setRunning(false);
    }
  };

  const handleRunBatchJson = async (
    accounts: BatchAccountInput[],
    notifySlackFlag: boolean
  ) => {
    setErrorMessage(null);
    setRunning(true);
    startStepProgress();
    try {
      const results = await analyzeBatchJson(accounts, {
        force_refresh: false,
        notify_slack: notifySlackFlag,
      });
      await refreshData(results[0]?.id);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Batch analysis failed."
      );
    } finally {
      stopStepProgress();
      setRunning(false);
    }
  };

  const handleRunBatchCsv = async (file: File, notifySlackFlag: boolean) => {
    setErrorMessage(null);
    setRunning(true);
    startStepProgress();
    try {
      const results = await analyzeBatchCsv(file, {
        force_refresh: false,
        notify_slack: notifySlackFlag,
      });
      await refreshData(results[0]?.id);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "CSV batch upload failed."
      );
    } finally {
      stopStepProgress();
      setRunning(false);
    }
  };

  const handleSeedDemo = async () => {
    setErrorMessage(null);
    setSeeding(true);
    setRunning(true);
    startStepProgress();
    try {
      const data = await seedDemo(false);
      setRuns(data.runs);
      setMetrics(data.metrics);
      if (data.runs.length > 0) {
        setSelectedId(data.runs[0].id);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Demo seeding failed."
      );
    } finally {
      stopStepProgress();
      setSeeding(false);
      setRunning(false);
    }
  };

  const handleResyncHubspot = async (runId: string) => {
    setErrorMessage(null);
    setResyncing(true);
    try {
      const updated = await resyncHubspot(runId);
      setRuns((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "HubSpot re-sync failed."
      );
    } finally {
      setResyncing(false);
    }
  };

  const handleNotifySlack = async (runId: string) => {
    setErrorMessage(null);
    setSendingSlack(true);
    try {
      const updated = await notifySlack(runId);
      setRuns((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Slack dispatch failed."
      );
    } finally {
      setSendingSlack(false);
    }
  };

  const handlePolicyApplied = async (res: PolicyApplyResponse) => {
    setPolicy(res.policy);
    await refreshData(selectedId ?? undefined);
  };

  const selectedRun = runs.find((r) => r.id === selectedId) ?? runs[0] ?? null;

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#141413]">
      <TopBar
        health={health}
        metrics={metrics}
        policy={policy}
        icpConfig={icpConfig}
        seeding={seeding}
        onSeedDemo={handleSeedDemo}
        onOpenHowItWorks={() => setHowItWorksOpen(true)}
        onOpenPolicy={() => setPolicyDrawerOpen(true)}
        onOpenWorkspaceConfig={() => setWorkspaceConfigOpen(true)}
      />

      {/* Promoted Zero-Touch Live Automation Bar */}
      <AutomationBar
        status={automationStatus}
        pollingNow={pollingNow}
        toggling={togglingWatcher}
        simulatorOpen={simulatorOpen}
        onToggleWatcher={handleToggleWatcher}
        onPollNow={handlePollNow}
        onToggleSimulator={() => setSimulatorOpen((o) => !o)}
      />

      {/* Collapsible Test / Trigger Simulator Drawer */}
      <TriggerPanel
        open={simulatorOpen}
        running={running}
        activeStepIndex={activeStepIndex}
        errorMessage={errorMessage}
        onRunSingle={handleRunSingle}
        onRunInboundWebhook={handleRunInboundWebhook}
        onRunBatchJson={handleRunBatchJson}
        onRunBatchCsv={handleRunBatchCsv}
      />

      {/* 3-Column Main RevOps Console */}
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-4 px-4 py-4 sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <AccountQueue
            runs={runs}
            selectedId={selectedRun?.id ?? null}
            onSelect={(r) => setSelectedId(r.id)}
          />
        </div>

        <div className="lg:col-span-6">
          <CommercialBrief run={selectedRun} />
        </div>

        <div className="lg:col-span-3">
          <ActionTelemetryRail
            run={selectedRun}
            resyncing={resyncing}
            sendingSlack={sendingSlack}
            onResyncHubspot={handleResyncHubspot}
            onNotifySlack={handleNotifySlack}
          />
        </div>
      </div>

      <HowItWorksModal
        open={howItWorksOpen}
        onClose={() => setHowItWorksOpen(false)}
        metrics={metrics}
        health={health}
        policy={policy}
      />

      <PolicyDrawer
        open={policyDrawerOpen}
        activePolicy={policy}
        onClose={() => setPolicyDrawerOpen(false)}
        onPolicyApplied={handlePolicyApplied}
      />

      <WorkspaceConfigDrawer
        open={workspaceConfigOpen}
        activeConfig={icpConfig}
        onClose={() => setWorkspaceConfigOpen(false)}
        onConfigSaved={(cfg) => setIcpConfig(cfg)}
      />
    </div>
  );
}
