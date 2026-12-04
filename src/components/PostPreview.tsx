"use client";

import { useState } from "react";

interface Props {
  initialContent: string;
  linkUrl?: string;
  authorName: string;
  authorHeadline?: string;
  authorAvatar?: string;
  signalId?: number;
  onClose: () => void;
}

export default function PostPreview({
  initialContent,
  linkUrl,
  authorName,
  authorHeadline,
  authorAvatar,
  signalId,
  onClose,
}: Props) {
  const [content, setContent] = useState(initialContent);
  const [posting, setPosting] = useState(false);
  const [posted, setPosted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePost() {
    setPosting(true);
    setError(null);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signalId, content, linkUrl, publish: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Post failed");
      setPosted(true);
      setTimeout(onClose, 1500);
    } catch (err) {
      setError(String(err));
    } finally {
      setPosting(false);
    }
  }

  async function handleSaveDraft() {
    await fetch("/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ signalId, content, linkUrl, publish: false }),
    });
    onClose();
  }

  const charCount = content.length;
  const overLimit = charCount > 3000;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">LinkedIn Post Preview</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">
              &times;
            </button>
          </div>

          {/* LinkedIn preview card */}
          <div className="border border-gray-200 rounded-lg p-4 mb-4 bg-white">
            <div className="flex items-center gap-3 mb-3">
              {authorAvatar ? (
                <img src={authorAvatar} alt={authorName} className="w-10 h-10 rounded-full" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-linkedin flex items-center justify-center text-white font-semibold text-sm">
                  {authorName.charAt(0)}
                </div>
              )}
              <div>
                <div className="font-semibold text-sm text-gray-900">{authorName}</div>
                {authorHeadline && (
                  <div className="text-xs text-gray-500">{authorHeadline}</div>
                )}
              </div>
            </div>
            <p className="text-sm text-gray-800 whitespace-pre-wrap">{content}</p>
            {linkUrl && (
              <div className="mt-3 border border-gray-200 rounded p-2 text-xs text-linkedin truncate">
                {linkUrl}
              </div>
            )}
          </div>

          {/* Editor */}
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full border border-gray-300 rounded-lg p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-linkedin"
            rows={8}
          />
          <div className={`text-xs text-right mt-1 ${overLimit ? "text-red-500" : "text-gray-400"}`}>
            {charCount} / 3000
          </div>

          {error && (
            <div className="mt-2 text-sm text-red-600 bg-red-50 rounded p-2">{error}</div>
          )}
          {posted && (
            <div className="mt-2 text-sm text-green-600 bg-green-50 rounded p-2">Posted!</div>
          )}

          <div className="flex justify-end gap-2 mt-4">
            <button
              onClick={handleSaveDraft}
              className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Save Draft
            </button>
            <button
              onClick={handlePost}
              disabled={posting || overLimit || posted}
              className="px-4 py-2 text-sm text-white bg-linkedin rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {posting ? "Posting..." : "Post to LinkedIn"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
