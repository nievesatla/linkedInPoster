"use client";

import { useEffect, useState } from "react";

interface SignalPref {
  topic: string;
  keywords: string;
  enabled: boolean;
}

interface Profile {
  displayName: string;
  role: string;
  industry: string;
  bio: string;
  postingTone: string;
  autoPostMaxPerDay: number;
}

export default function SettingsPage() {
  const [profile, setProfile] = useState<Profile>({
    displayName: "",
    role: "",
    industry: "",
    bio: "",
    postingTone: "professional",
    autoPostMaxPerDay: 1,
  });
  const [prefs, setPrefs] = useState<SignalPref[]>([]);
  const [linkedIn, setLinkedIn] = useState<{ connected: boolean; name?: string; expired?: boolean }>({
    connected: false,
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        if (data.profile) {
          const { signalPreferences, ...p } = data.profile;
          setProfile(p);
          setPrefs(signalPreferences ?? []);
        }
        setLinkedIn(data.linkedIn);
      });
  }, []);

  function addPref() {
    setPrefs((p) => [...p, { topic: "", keywords: "", enabled: true }]);
  }

  function removePref(i: number) {
    setPrefs((p) => p.filter((_, idx) => idx !== i));
  }

  function updatePref(i: number, field: keyof SignalPref, value: string | boolean) {
    setPrefs((p) => p.map((pref, idx) => (idx === i ? { ...pref, [field]: value } : pref)));
  }

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...profile, signalPreferences: prefs }),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="space-y-8">
      <h1 className="text-xl font-semibold text-gray-900">Settings</h1>

      {/* LinkedIn account */}
      <section className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="font-semibold text-gray-900 mb-4">LinkedIn Account</h2>
        {linkedIn.connected ? (
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-gray-800">{linkedIn.name}</div>
              {linkedIn.expired && (
                <div className="text-xs text-red-500 mt-0.5">Token expired</div>
              )}
            </div>
            <a
              href="/api/auth/linkedin"
              className="px-3 py-1.5 text-sm text-linkedin border border-linkedin rounded-lg hover:bg-blue-50"
            >
              {linkedIn.expired ? "Reconnect" : "Reauthorize"}
            </a>
          </div>
        ) : (
          <a
            href="/api/auth/linkedin"
            className="inline-block px-4 py-2 text-sm text-white bg-linkedin rounded-lg hover:bg-blue-700"
          >
            Connect LinkedIn
          </a>
        )}
      </section>

      {/* User profile */}
      <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h2 className="font-semibold text-gray-900">Your Profile</h2>
        <p className="text-xs text-gray-500">
          Used to tailor post tone and relevance. The more specific, the better.
        </p>

        {(["displayName", "role", "industry"] as const).map((field) => (
          <div key={field}>
            <label className="block text-xs font-medium text-gray-600 mb-1 capitalize">
              {field.replace(/([A-Z])/g, " $1")}
            </label>
            <input
              type="text"
              value={profile[field]}
              onChange={(e) => setProfile((p) => ({ ...p, [field]: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-linkedin"
            />
          </div>
        ))}

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Bio / Positioning
          </label>
          <textarea
            value={profile.bio}
            onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value }))}
            rows={3}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-linkedin resize-none"
            placeholder="Short bio used to shape post voice..."
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Posting Tone</label>
          <select
            value={profile.postingTone}
            onChange={(e) => setProfile((p) => ({ ...p, postingTone: e.target.value }))}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-linkedin"
          >
            <option value="professional">Professional</option>
            <option value="casual">Casual</option>
            <option value="thought-leader">Thought Leader</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Auto-post max per day
          </label>
          <input
            type="number"
            min={1}
            max={5}
            value={profile.autoPostMaxPerDay}
            onChange={(e) =>
              setProfile((p) => ({ ...p, autoPostMaxPerDay: parseInt(e.target.value) }))
            }
            className="w-20 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-linkedin"
          />
        </div>
      </section>

      {/* Signal preferences */}
      <section className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-semibold text-gray-900">Signal Topics</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Topics and keywords to watch for post suggestions
            </p>
          </div>
          <button
            onClick={addPref}
            className="text-sm text-linkedin hover:underline"
          >
            + Add topic
          </button>
        </div>

        <div className="space-y-3">
          {prefs.map((pref, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={pref.enabled}
                onChange={(e) => updatePref(i, "enabled", e.target.checked)}
                className="accent-linkedin"
              />
              <input
                type="text"
                value={pref.topic}
                onChange={(e) => updatePref(i, "topic", e.target.value)}
                placeholder="Topic (e.g. AI)"
                className="w-32 border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-linkedin"
              />
              <input
                type="text"
                value={pref.keywords}
                onChange={(e) => updatePref(i, "keywords", e.target.value)}
                placeholder="Keywords, comma-separated"
                className="flex-1 border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-linkedin"
              />
              <button
                onClick={() => removePref(i)}
                className="text-gray-400 hover:text-red-500 text-lg"
              >
                &times;
              </button>
            </div>
          ))}
          {prefs.length === 0 && (
            <p className="text-sm text-gray-400">No topics yet.</p>
          )}
        </div>
      </section>

      <div className="flex items-center gap-3">
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-5 py-2 text-sm text-white bg-linkedin rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Settings"}
        </button>
        {saved && <span className="text-sm text-green-600">Saved</span>}
      </div>
    </div>
  );
}
