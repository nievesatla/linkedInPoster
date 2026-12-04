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

interface Props {
  signal: Signal;
  authorName: string;
  authorHeadline?: string;
  authorAvatar?: string;
}

function generateDraftPost(signal: Signal, authorName: string): string {
  // Stub — replace with Claude API call once signal-to-post generation is wired up
  return `${signal.title}\n\n${signal.summary}\n\n${signal.url ? `Read more: ${signal.url}` : ""}\n\n#LinkedIn #${signal.topic ?? "Industry"}`.trim();
}

export default function SignalCard({ signal, authorName, authorHeadline, authorAvatar }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const draft = generateDraftPost(signal, authorName);

  return (
    <>
      <div
        className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
        onClick={() => setExpanded((v) => !v)}
      >
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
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

              {/* Suggested post preview (collapsed) */}
              <div className="mt-4 bg-gray-50 rounded-lg p-3">
                <div className="text-xs font-medium text-gray-500 mb-1">Suggested post</div>
                <p className="text-sm text-gray-700 line-clamp-3">{draft}</p>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowPreview(true);
                }}
                className="mt-3 w-full py-2 text-sm text-white bg-linkedin rounded-lg hover:bg-blue-700 transition-colors"
              >
                Review &amp; Post
              </button>
            </div>
          )}
        </div>
      </div>

      {showPreview && (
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
