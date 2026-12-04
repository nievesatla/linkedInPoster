"use client";

import { useEffect, useState } from "react";
import SignalCard from "@/components/SignalCard";
import AutoPostToggle from "@/components/AutoPostToggle";

interface Signal {
  id: number;
  title: string;
  summary: string;
  url?: string | null;
  source?: string | null;
  topic?: string | null;
}

interface Profile {
  displayName?: string;
  role?: string;
  industry?: string;
  bio?: string;
  postingTone?: string;
  autoPostEnabled?: boolean;
}

interface LinkedInStatus {
  connected: boolean;
  name?: string;
  headline?: string;
  avatarUrl?: string;
  expired?: boolean;
}

export default function Dashboard() {
  const [signals, setSignals] = useState<Signal[]>([]);
  const [linkedIn, setLinkedIn] = useState<LinkedInStatus>({ connected: false });
  const [profile, setProfile] = useState<Profile | null>(null);
  const [autoPost, setAutoPost] = useState(false);
  const [autoPostLoading, setAutoPostLoading] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [signalRes, settingsRes] = await Promise.all([
        fetch("/api/signals"),
        fetch("/api/settings"),
      ]);
      const signalData = await signalRes.json();
      const settingsData = await settingsRes.json();
      setSignals(signalData);
      setLinkedIn(settingsData.linkedIn);
      setProfile(settingsData.profile);
      setAutoPost(settingsData.profile?.autoPostEnabled ?? false);
      setLoading(false);
    }
    load();
  }, []);

  async function handleAutoPostChange(enabled: boolean) {
    setAutoPostLoading(true);
    const res = await fetch("/api/autopost", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled }),
    });
    const data = await res.json();
    setAutoPost(data.autoPostEnabled);
    setAutoPostLoading(false);
  }

  function handleReject(id: number) {
    setSignals((s) => s.filter((sig) => sig.id !== id));
  }

  const profileIncomplete = !profile?.role && !profile?.bio;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">Loading signals...</div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Suggested Posts</h1>
          <p className="text-sm text-gray-500 mt-0.5">{signals.length} signals</p>
        </div>
        <AutoPostToggle
          enabled={autoPost}
          onChange={handleAutoPostChange}
          loading={autoPostLoading}
        />
      </div>

      {!linkedIn.connected && (
        <div className="mb-4 bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <div className="text-sm font-medium text-yellow-800">LinkedIn not connected</div>
            <div className="text-xs text-yellow-700 mt-0.5">Connect to enable posting</div>
          </div>
          <a href="/api/auth/linkedin" className="px-4 py-2 text-sm text-white bg-linkedin rounded-lg hover:bg-blue-700">
            Connect
          </a>
        </div>
      )}
      {linkedIn.connected && linkedIn.expired && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-xl p-4 flex items-center justify-between">
          <div className="text-sm font-medium text-red-800">LinkedIn token expired</div>
          <a href="/api/auth/linkedin" className="px-4 py-2 text-sm text-white bg-linkedin rounded-lg">Reconnect</a>
        </div>
      )}
      {profileIncomplete && (
        <div className="mb-4 bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <div className="text-sm font-medium text-blue-800">Profile incomplete</div>
            <div className="text-xs text-blue-700 mt-0.5">Add your role and bio to improve post suggestions</div>
          </div>
          <a href="/settings" className="px-4 py-2 text-sm text-linkedin border border-linkedin rounded-lg hover:bg-blue-50">
            Set up profile
          </a>
        </div>
      )}

      <div className="space-y-3">
        {signals.length === 0 && (
          <div className="text-center text-gray-400 py-16">
            No signals. Configure topics in <a href="/settings" className="text-linkedin hover:underline">Settings</a>.
          </div>
        )}
        {signals.map((signal) => (
          <SignalCard
            key={signal.id}
            signal={signal}
            authorName={linkedIn.name ?? "You"}
            authorHeadline={linkedIn.headline}
            authorAvatar={linkedIn.avatarUrl}
            profile={profile ?? undefined}
            onReject={handleReject}
          />
        ))}
      </div>
    </div>
  );
}
