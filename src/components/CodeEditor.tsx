/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Play, RotateCcw, HelpCircle } from "lucide-react";

interface CodeEditorProps {
  code: string;
  onChange: (newCode: string) => void;
  currentLineIdx: number;
  errorLineIdx?: number;
  errorMessage?: string;
  onRun: () => void;
}

export default function CodeEditor({
  code,
  onChange,
  currentLineIdx,
  errorLineIdx,
  errorMessage,
  onRun,
}: CodeEditorProps) {
  const lines = code.split("\n");

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChange(e.target.value);
  };

  return (
    <div className="flex flex-col h-full bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl">
      {/* Header Bar */}
      <div className="flex items-center justify-between px-4 py-3 bg-zinc-950/80 border-b border-zinc-800/80">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <span className="w-3 h-3 rounded-full bg-rose-500 block" />
            <span className="w-3 h-3 rounded-full bg-amber-500 block" />
            <span className="w-3 h-3 rounded-full bg-emerald-500 block" />
          </div>
          <span className="ml-2 text-xs font-mono text-zinc-400 font-medium">main.py</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onRun}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-sans text-xs font-medium cursor-pointer transition-colors shadow-sm"
          >
            <Play size={12} className="fill-current" />
            <span>코드 로드</span>
          </button>
        </div>
      </div>

      {/* Editor Main Canvas */}
      <div className="flex-1 flex overflow-hidden font-mono text-sm relative">
        {/* Line Numbers with Execution Indicator */}
        <div className="w-12 bg-zinc-950/40 text-right pr-3 select-none flex flex-col py-4 border-r border-zinc-800/40 text-zinc-600">
          {lines.map((_, idx) => {
            const isActive = idx === currentLineIdx;
            const isError = idx === errorLineIdx;

            return (
              <div
                key={idx}
                className={`h-6 leading-6 text-xs flex items-center justify-end gap-1.5 transition-all ${
                  isActive
                    ? "text-emerald-400 font-bold scale-105"
                    : isError
                    ? "text-rose-400 font-bold"
                    : ""
                }`}
              >
                {isActive && (
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping absolute left-1" />
                )}
                {isActive && <span className="text-[10px] text-emerald-400">▶</span>}
                {isError && <span className="text-[10px] text-rose-500">✗</span>}
                <span>{idx + 1}</span>
              </div>
            );
          })}
        </div>

        {/* Textarea Overlay + Syntax Display Container */}
        <div className="flex-1 relative overflow-auto py-4 px-1 min-h-[300px]">
          {/* Decorative backdrop highlighting active trace line */}
          <div className="absolute left-0 top-4 right-0 pointer-events-none select-none">
            {lines.map((_, idx) => {
              const isActive = idx === currentLineIdx;
              const isError = idx === errorLineIdx;

              return (
                <div
                  key={idx}
                  className={`h-6 transition-colors duration-200 ${
                    isActive
                      ? "bg-emerald-500/10 border-l-2 border-emerald-500"
                      : isError
                      ? "bg-rose-500/10 border-l-2 border-rose-500"
                      : "border-l-2 border-transparent"
                  }`}
                />
              );
            })}
          </div>

          {/* Actual Code Textarea */}
          <textarea
            value={code}
            onChange={handleTextareaChange}
            spellCheck={false}
            className="absolute left-1 top-4 right-0 bottom-4 w-[98%] h-[calc(100%-2rem)] bg-transparent text-zinc-100 resize-none outline-none font-mono text-sm leading-6 pr-4 whitespace-nowrap z-10"
            style={{
              caretColor: "#10b981",
              tabSize: 4,
            }}
            placeholder="# 여기에 파이썬 반복문 코드를 작성하세요"
          />
        </div>
      </div>

      {/* Compiler or Syntax Error Footer Tray */}
      {errorMessage && (
        <div className="px-4 py-3 bg-rose-950/40 border-t border-rose-900/40 text-zinc-200 font-mono text-xs flex flex-col gap-1 select-text">
          <div className="flex items-center gap-1.5 text-rose-400 font-sans font-semibold">
            <span>⚠️ PYTHON SYNTAX ERROR / RUNTIME EXCEPTION</span>
          </div>
          <p className="text-rose-300 leading-relaxed mt-1 bg-rose-950/60 p-2 rounded border border-rose-800/30 whitespace-pre-wrap">
            {`Line ${errorLineIdx !== undefined ? errorLineIdx + 1 : "?"}: `}
            {errorMessage}
          </p>
          <span className="text-[10px] text-rose-400/70 font-sans mt-1">
            * 힌트: 들여쓰기(Indent - 공백 4칸)가 맞지 않거나, 변수 수식 대입법 및 괄호 짝을 다시 점검해 주세요.
          </span>
        </div>
      )}

      {/* Editor Footer / Info Tip */}
      {!errorMessage && (
        <div className="px-4 py-2 bg-zinc-950/60 border-t border-zinc-800/60 text-[11px] text-zinc-500 font-sans flex items-center justify-between">
          <span className="flex items-center gap-1">
            <HelpCircle size={12} className="text-zinc-600" />
            <span>줄 바꿈이나 코드를 자유롭게 수정하고 '코드 로드'를 마우스 클릭해 보세요.</span>
          </span>
          <span className="font-mono text-[10px] text-zinc-600">Tab = Spaces (4)</span>
        </div>
      )}
    </div>
  );
}
