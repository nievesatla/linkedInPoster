"use client";

interface Props {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
  loading?: boolean;
}

export default function AutoPostToggle({ enabled, onChange, loading }: Props) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm font-medium text-gray-700">Auto Post</span>
      <button
        onClick={() => onChange(!enabled)}
        disabled={loading}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-linkedin focus:ring-offset-2 disabled:opacity-50 ${
          enabled ? "bg-linkedin" : "bg-gray-300"
        }`}
        role="switch"
        aria-checked={enabled}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
            enabled ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
      {enabled && (
        <span className="text-xs text-linkedin font-medium">ON — posting automatically</span>
      )}
    </div>
  );
}
