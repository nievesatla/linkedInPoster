"use client";

import { useEffect, useState } from "react";

interface Post {
  id: number;
  content: string;
  linkUrl?: string | null;
  status: string;
  createdAt: string;
  signal?: { title: string; topic?: string | null } | null;
}

function DraftCard({ post, onPublish, onDelete }: {
  post: Post;
  onPublish: (id: number, content: string) => void;
  onDelete: (id: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [content, setContent] = useState(post.content);
  const [publishing, setPublishing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePublish() {
    setPublishing(true);
    setError(null);
    try {
      const res = await fetch(`/api/posts/${post.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, publish: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
      onPublish(post.id, content);
    } catch (err) {
      setError(String(err));
    } finally {
      setPublishing(false);
    }
  }

  async function handleSave() {
    await fetch(`/api/posts/${post.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });
    setEditing(false);
  }

  async function handleDelete() {
    setDeleting(true);
    await fetch(`/api/posts/${post.id}`, { method: "DELETE" });
    onDelete(post.id);
  }

  const charCount = content.length;

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          {post.signal?.topic && (
            <span className="inline-block text-xs font-medium text-linkedin bg-blue-50 rounded-full px-2 py-0.5 mb-1">
              {post.signal.topic}
            </span>
          )}
          {post.signal?.title && (
            <div className="text-xs text-gray-500 line-clamp-1">{post.signal.title}</div>
          )}
        </div>
        <span className="text-xs text-gray-400 shrink-0">
          {new Date(post.createdAt).toLocaleDateString()}
        </span>
      </div>

      {editing ? (
        <div>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full border border-gray-300 rounded-lg p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-linkedin"
            rows={6}
          />
          <div className={`text-xs text-right mt-1 ${charCount > 3000 ? "text-red-500" : "text-gray-400"}`}>
            {charCount} / 3000
          </div>
          <div className="flex gap-2 mt-2">
            <button onClick={handleSave} className="px-3 py-1.5 text-xs text-white bg-linkedin rounded-lg hover:bg-blue-700">
              Save
            </button>
            <button onClick={() => { setContent(post.content); setEditing(false); }} className="px-3 py-1.5 text-xs text-gray-500 border border-gray-300 rounded-lg hover:bg-gray-50">
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-gray-800 whitespace-pre-wrap line-clamp-5">{content}</p>
      )}

      {error && <div className="mt-2 text-sm text-red-600 bg-red-50 rounded p-2">{error}</div>}

      <div className="flex gap-2 mt-4">
        <button
          onClick={handlePublish}
          disabled={publishing || charCount > 3000}
          className="flex-1 py-2 text-sm text-white bg-linkedin rounded-lg hover:bg-blue-700 disabled:opacity-40"
        >
          {publishing ? "Posting..." : "Post to LinkedIn"}
        </button>
        {!editing && (
          <button
            onClick={() => setEditing(true)}
            className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Edit
          </button>
        )}
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="px-4 py-2 text-sm text-red-600 border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-40"
        >
          Delete
        </button>
      </div>
    </div>
  );
}

export default function DraftsPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"draft" | "posted" | "failed">("draft");

  useEffect(() => {
    fetch("/api/posts")
      .then((r) => r.json())
      .then((data) => { setPosts(data); setLoading(false); });
  }, []);

  function handlePublish(id: number) {
    setPosts((p) => p.map((post) => post.id === id ? { ...post, status: "posted" } : post));
  }

  function handleDelete(id: number) {
    setPosts((p) => p.filter((post) => post.id !== id));
  }

  const filtered = posts.filter((p) => p.status === filter || (filter === "draft" && p.status === "queued"));
  const counts = {
    draft: posts.filter((p) => p.status === "draft" || p.status === "queued").length,
    posted: posts.filter((p) => p.status === "posted").length,
    failed: posts.filter((p) => p.status === "failed").length,
  };

  return (
    <div>
      <h1 className="text-xl font-semibold text-gray-900 mb-6">Posts</h1>

      <div className="flex gap-2 mb-6">
        {(["draft", "posted", "failed"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-4 py-1.5 text-sm rounded-full border transition-colors ${
              filter === tab
                ? "bg-linkedin text-white border-linkedin"
                : "text-gray-600 border-gray-300 hover:bg-gray-50"
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
            {counts[tab] > 0 && (
              <span className="ml-1.5 text-xs opacity-75">({counts[tab]})</span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-gray-400 text-center py-16">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="text-gray-400 text-center py-16">No {filter} posts.</div>
      ) : (
        <div className="space-y-4">
          {filtered.map((post) => (
            <DraftCard
              key={post.id}
              post={post}
              onPublish={handlePublish}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
