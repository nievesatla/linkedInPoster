"use client";

import { useState } from "react";
import PostPreview from "./PostPreview";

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
}

interface Props {
  signal: Signal;
  authorName: string;
  authorHeadline?: string;
  authorAvatar?: string;
  profile?: Profile;
  onReject: (id: number) => void;
}

export default function SignalCard({
  signal,
  authorName,
  authorHeadline,
  authorAvatar,
  profile,
  onReject,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [take, setTake] = useState("");

  async function handleExpand() {
    setExpanded((v) => {
      if (!v && !draft) loadDraft();
      return !v;
    });
  }

  async function loadDraft(withTake = "") {
    setGenerating(true);
    try {
      const res = await fetch("/api/generate-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signal, profile, take: withTake }),
      });
      const data = await res.json();
      setDraft(data.content ?? "");
    } catch {
      setDraft("");
    } finally {
      setGenerating(false);
    }
  }

  async function handleReject(e: React.MouseEvent) {
    e.stopPropagation();
    setRejecting(true);
    await fetch(`/api/signals/${signal.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rejected: true }),
    });
    onReject(signal.id);
  }

  return (
    <>
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
        <div className="p-5">
          <div
            className="flex items-start justify-between gap-3 cursor-pointer"
            onClick={handleExpand}
          >
            <div className="flex-1">
              {signal.topic && (
                <span className="inline-block text-xs font-medium text-linkedin bg-blue-50 rounded-full px-2 py-0.5 mb-2">
                  {signal.topic}
                </span>
              )}
              <h3 className="font-semibold text-gray-900 text-sm leading-snug">{signal.title}</h3>
              {signal.source && (
                <span className="text-xs text-gray-400 mt-1 block">{signal.source}</span>
              )}
            </div>
            <span className="text-gray-400 text-lg select-none">{expanded ? "▲" : "▼"}</span>
          </div>

          {expanded && (
            <div className="mt-4 border-t border-gray-100 pt-4">
              <p className="text-sm text-gray-700 leading-relaxed">{signal.summary}</p>
              {signal.url && (
                <a
                  href={signal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-2 text-xs text-linkedin hover:underline"
                  onClick={(e) => e.stopPropagation()}
                >
                  Source article
                </a>
              )}

              {/* Suggested post */}
              <div className="mt-4 bg-gray-50 rounded-lg p-3">
                <div className="text-xs font-medium text-gray-500 mb-1">Suggested post</div>
                {generating ? (
                  <div className="text-sm text-gray-400 animate-pulse">Generating...</div>
                ) : (
                  <p className="text-sm text-gray-700 line-clamp-4 whitespace-pre-wrap">
                    {draft ?? ""}
                  </p>
                )}
              </div>

              {/* Alex's own opinion: the post gets rebuilt around it */}
              <div className="mt-3" onClick={(e) => e.stopPropagation()}>
                <label className="text-xs font-medium text-gray-500 block mb-1">
                  Your take (optional)
                </label>
                <textarea
                  value={take}
                  onChange={(e) => setTake(e.target.value)}
                  rows={3}
                  placeholder="What do you actually think about this? Rough notes are fine."
                  className="w-full text-sm border border-gray-200 rounded-lg p-2 focus:outline-none focus:ring-1 focus:ring-linkedin"
                />
                <button
                  onClick={() => loadDraft(take)}
                  disabled={generating || !take.trim()}
                  className="mt-1 px-3 py-1.5 text-xs text-linkedin border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors disabled:opacity-40"
                >
                  {generating ? "Writing..." : "Rewrite around my take"}
                </button>
              </div>

              <div className="flex gap-2 mt-3">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowPreview(true);
                  }}
                  disabled={generating || !draft}
                  className="flex-1 py-2 text-sm text-white bg-linkedin rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-40"
                >
                  Review &amp; Post
                </button>
                <button
                  onClick={handleReject}
                  disabled={rejecting}
                  className="px-4 py-2 text-sm text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-40"
                >
                  {rejecting ? "Dismissing..." : "Reject"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {showPreview && draft && (
        <PostPreview
          initialContent={draft}
          linkUrl={signal.url ?? undefined}
          authorName={authorName}
          authorHeadline={authorHeadline}
          authorAvatar={authorAvatar}
          signalId={signal.id}
          onClose={() => setShowPreview(false)}
        />
      )}
    </>
  );
}
