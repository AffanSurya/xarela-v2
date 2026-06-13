import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface MarkdownRendererProps {
  content: string;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <div className="space-y-4 text-sm">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
      components={{
        p: ({ node, ...props }) => <p className="leading-relaxed" {...props} />,
        strong: ({ node, ...props }) => <strong className="font-semibold text-zinc-100" {...props} />,
        a: ({ node, ...props }) => <a className="text-violet-400 hover:text-violet-300 hover:underline transition-colors" target="_blank" rel="noopener noreferrer" {...props} />,
        ul: ({ node, ...props }) => <ul className="list-disc pl-5 space-y-1.5" {...props} />,
        ol: ({ node, ...props }) => <ol className="list-decimal pl-5 space-y-1.5" {...props} />,
        li: ({ node, ...props }) => <li className="marker:text-zinc-500 pl-1" {...props} />,
        h1: ({ node, ...props }) => <h1 className="text-lg font-bold text-zinc-100 mt-5 mb-2" {...props} />,
        h2: ({ node, ...props }) => <h2 className="text-base font-bold text-zinc-100 mt-5 mb-2" {...props} />,
        h3: ({ node, ...props }) => <h3 className="text-sm font-bold text-zinc-100 mt-4 mb-2" {...props} />,
        blockquote: ({ node, ...props }) => <blockquote className="border-l-2 border-violet-500/50 pl-4 italic text-zinc-400 bg-violet-500/5 py-2 rounded-r-lg" {...props} />,
        code: ({ node, className, children, ...props }) => {
          const match = /language-(\w+)/.exec(className || '');
          const isInline = !match && !String(children).includes('\n');
          return isInline ? (
            <code className="bg-zinc-950 border border-white/10 text-violet-300 px-1.5 py-0.5 rounded-md text-xs font-mono" {...props}>
              {children}
            </code>
          ) : (
            <div className="rounded-xl overflow-hidden border border-white/10 bg-zinc-950 my-3">
              <div className="bg-zinc-900 px-4 py-1.5 border-b border-white/5 text-xs text-zinc-500 font-mono flex justify-between items-center">
                <span>{match?.[1] || 'code'}</span>
              </div>
              <pre className="p-4 overflow-x-auto text-xs font-mono text-zinc-300">
                <code {...props}>{children}</code>
              </pre>
            </div>
          );
        },
        table: ({ node, ...props }) => (
          <div className="overflow-x-auto my-4 rounded-xl border border-white/10 bg-zinc-950/50">
            <table className="w-full text-left text-sm" {...props} />
          </div>
        ),
        thead: ({ node, ...props }) => <thead className="bg-zinc-900/80 text-zinc-300 border-b border-white/10" {...props} />,
        tbody: ({ node, ...props }) => <tbody className="divide-y divide-white/5" {...props} />,
        tr: ({ node, ...props }) => <tr className="hover:bg-white/5 transition-colors" {...props} />,
        th: ({ node, ...props }) => <th className="px-4 py-3 font-semibold" {...props} />,
        td: ({ node, ...props }) => <td className="px-4 py-3 text-zinc-400" {...props} />,
      }}
    >
      {content}
      </ReactMarkdown>
    </div>
  );
}
