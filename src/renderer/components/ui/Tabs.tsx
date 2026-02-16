import type { ReactNode } from 'react';

interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
}

interface TabsProps {
  tabs: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}

export function Tabs({ tabs, activeId, onChange, className = '' }: TabsProps) {
  return (
    <div className={`flex flex-col flex-1 min-h-0 ${className}`}>
      <div
        className="flex border-b border-default"
        role="tablist"
        aria-label="Tabs"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeId === tab.id}
            aria-controls={`panel-${tab.id}`}
            id={`tab-${tab.id}`}
            tabIndex={activeId === tab.id ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={`px-4 py-2.5 text-body font-medium transition duration-150 border-b-2 -mb-px focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-inset ${
              activeId === tab.id
                ? 'border-primary text-neutral-text'
                : 'border-transparent text-neutral-caption hover:text-neutral-muted'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div
        className="flex-1 min-h-0 overflow-hidden"
        role="tabpanel"
        id={`panel-${activeId}`}
        aria-labelledby={`tab-${activeId}`}
      >
        {tabs.find((t) => t.id === activeId)?.content}
      </div>
    </div>
  );
}
