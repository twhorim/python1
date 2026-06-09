/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Database, Terminal, BarChart3, HelpCircle, CornerDownRight, Binary } from "lucide-react";
import { TraceStep } from "../types";

interface VisualizerProps {
  currentStep?: TraceStep;
  allSteps: TraceStep[];
  activeStepIdx: number;
}

export default function Visualizer({ currentStep, allSteps, activeStepIdx }: VisualizerProps) {
  // Select which numeric variable to analyze on the SVG Trend line Chart
  const [selectedChartVar, setSelectedChartVar] = useState<string>("");

  if (!currentStep) {
    return (
      <div className="flex flex-col items-center justify-center p-8 h-full min-h-[400px] border border-dashed border-zinc-800 rounded-2xl bg-zinc-950/40 text-zinc-500 font-sans text-xs">
        <Database size={24} className="mb-2 text-zinc-650 animate-pulse" />
        <span>코드를 성공적으로 로드하면 여기에 단계별 실시간 시각화가 등장합니다.</span>
      </div>
    );
  }

  // Auto-detect numeric variables available in variableHistory
  const variablesSnapshot = currentStep.variables;
  const historyKeys = Object.keys(currentStep.variableHistory);
  const numericVars = historyKeys.filter(key => {
    // Find first non-null value in history of this variable to check if it's a number
    const list = currentStep.variableHistory[key];
    const firstNum = list.find(v => v !== null && typeof v === "number");
    return firstNum !== undefined;
  });

  // Set default chart target if current target is not valid
  if (numericVars.length > 0 && (!selectedChartVar || !numericVars.includes(selectedChartVar))) {
    setSelectedChartVar(numericVars[0]);
  }

  // Check if target variable represents an array/list
  const renderMemoryCell = (name: string, value: any, isTarget: boolean) => {
    const isArray = Array.isArray(value);

    if (isArray) {
      // It is a Python list! Render it as a list array track
      const arr = value as any[];
      const loopContext = currentStep.loopContext;
      const pointsToThisArr = loopContext && loopContext.collectionValues && 
        (loopContext.collectionName?.includes(name) || (arr.length === loopContext.collectionValues.length && arr.every((v, i) => v === loopContext.collectionValues![i])));

      return (
        <div key={name} className="flex flex-col gap-2 p-4 bg-zinc-950/60 border border-zinc-805 rounded-xl">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-semibold text-zinc-400 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-505 block" />
              {name} <span className="text-[10px] text-zinc-650 font-normal">({typeof value === "object" ? "list" : typeof value})</span>
            </span>
            <span className="font-mono text-[10px] text-zinc-500 font-semibold uppercase bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 rounded">
              list [{arr.length}]
            </span>
          </div>

          <div className="flex flex-col relative pt-1 pb-4">
            <div className="flex items-stretch divide-x divide-zinc-800 border border-zinc-800 rounded-lg overflow-hidden bg-zinc-950 max-w-full overflow-x-auto">
              {arr.map((item, idx) => {
                const isItemFocused = pointsToThisArr && loopContext && loopContext.currentIndex === idx;
                
                return (
                  <div
                    key={idx}
                    className={`flex-1 min-w-[56px] py-2.5 px-3 flex flex-col items-center justify-center transition-all ${
                      isItemFocused
                        ? "bg-emerald-555/15 outline-1 outline-emerald-500/40 relative z-10"
                        : "bg-zinc-950"
                    }`}
                  >
                    <span className="text-[10px] font-mono font-semibold text-zinc-600 mb-0.5">[{idx}]</span>
                    <span className={`font-mono text-xs font-bold ${isItemFocused ? "text-emerald-400" : "text-zinc-200"}`}>
                      {JSON.stringify(item)}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Pointer Indicator Arrow */}
            {pointsToThisArr && loopContext && loopContext.currentIndex !== undefined && (
              <div
                className="absolute bottom-[-1px] transition-all duration-300 ease-out flex flex-col items-center"
                style={{
                  // Position pointer arrow above target index grid block roughly
                  left: `${Math.min(95, Math.max(2, (loopContext.currentIndex / arr.length) * 100))}%`,
                  transform: "translateX(8px)",
                }}
              >
                <span className="text-emerald-400 font-bold text-[9px] animate-bounce mb-0.5">▲</span>
                <span className="bg-emerald-600/90 border border-emerald-505/30 text-[9px] text-zinc-50 font-mono px-1.5 py-0.5 rounded shadow-md whitespace-nowrap">
                  {loopContext.loopVar ?? "i"} = {JSON.stringify(loopContext.currentValue)}
                </span>
              </div>
            )}
          </div>
        </div>
      );
    }

    // Scalar variables (strings, integers, floats, booleans)
    return (
      <motion.div
        key={name}
        layoutId={`scope-${name}`}
        animate={
          isTarget
            ? {
                backgroundColor: "rgba(16, 185, 129, 0.12)",
                borderColor: "rgba(16, 185, 129, 0.4)",
                scale: 1.015,
              }
            : {
                backgroundColor: "rgba(9, 9, 11, 0.6)",
                borderColor: "rgba(39, 39, 42, 0.5)",
                scale: 1,
              }
        }
        transition={{ type: "spring", stiffness: 350, damping: 25 }}
        className="flex items-center justify-between p-3.5 border rounded-xl overflow-hidden shadow-sm"
      >
        <div className="flex flex-col">
          <span className="font-mono text-xs font-semibold text-zinc-400 flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full block ${isTarget ? "bg-emerald-400" : "bg-indigo-400"}`} />
            {name}
          </span>
          <span className="text-[10px] text-zinc-650 font-mono mt-0.5">Type: {typeof value}</span>
        </div>
        
        {/* Memory Grid Cell box */}
        <div className="flex items-center gap-1">
          <span className="text-zinc-600 text-[10px] font-mono mr-1.5">addr: 0x{name.charCodeAt(0).toString(16).padEnd(2, "0")}f</span>
          <div className={`px-3.5 py-2.5 rounded-lg border font-mono text-xs font-bold leading-none ${
            isTarget 
              ? "bg-emerald-950/80 border-emerald-855 text-emerald-400 shadow-sm" 
              : "bg-zinc-950 border-zinc-800 text-zinc-100"
          }`}>
            {value === null ? "None" : typeof value === "boolean" ? (value ? "True" : "False") : String(value)}
          </div>
        </div>
      </motion.div>
    );
  };

  // Generate SVG coordinate data points for selected variable
  const renderTrendChart = () => {
    if (!selectedChartVar) return null;

    const history = currentStep.variableHistory[selectedChartVar] || [];
    // Filter non-null and valid numbers
    const dataPoints: { step: number; val: number }[] = [];
    history.forEach((val, stepIdx) => {
      if (stepIdx <= activeStepIdx && val !== null && typeof val === "number") {
        dataPoints.push({ step: stepIdx, val });
      }
    });

    if (dataPoints.length === 0) {
      return (
        <div className="flex items-center justify-center h-36 bg-zinc-950/50 border border-zinc-850 rounded-xl text-zinc-600 text-xs font-sans">
          <span>변수 '{selectedChartVar}'의 수치 데이터 변화가 아직 누적되지 않았습니다.</span>
        </div>
      );
    }

    const width = 450;
    const height = 150;
    const padding = { top: 15, right: 20, bottom: 20, left: 35 };

    const maxVal = Math.max(...dataPoints.map(d => d.val), 1);
    const minVal = Math.min(...dataPoints.map(d => d.val), 0);
    const valRange = maxVal - minVal || 1;

    const maxStep = allSteps.length - 1 || 1;

    // Map logic to coordinates
    const getX = (step: number) => {
      return padding.left + (step / maxStep) * (width - padding.left - padding.right);
    };

    const getY = (val: number) => {
      const scale = (val - minVal) / valRange;
      return height - padding.bottom - scale * (height - padding.top - padding.bottom);
    };

    // Construct point string for polyline
    const pointsStr = dataPoints.map(d => `${getX(d.step)},${getY(d.val)}`).join(" ");

    return (
      <div className="bg-zinc-950 rounded-2xl border border-zinc-855 p-4 flex flex-col gap-2 relative">
        <div className="flex items-center justify-between pb-1.5 border-b border-zinc-900">
          <div className="flex items-center gap-1.5">
            <BarChart3 className="text-zinc-555" size={14} />
            <span className="font-sans text-xs font-semibold text-zinc-300">
              실시간 수치 변화 추이 차트 (Step 0 ~ {activeStepIdx})
            </span>
          </div>
          <select
            value={selectedChartVar}
            onChange={e => setSelectedChartVar(e.target.value)}
            className="bg-zinc-900 border border-zinc-800 text-zinc-300 text-[11px] rounded px-1.5 py-0.5 outline-none cursor-pointer focus:border-indigo-500 font-mono font-semibold"
          >
            {numericVars.map(v => (
              <option key={v} value={v}>
                변수: {v}
              </option>
            ))}
          </select>
        </div>

        {/* Custom SVG canvas */}
        <div className="w-full overflow-x-auto select-none mt-1">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[380px] h-36 overflow-visible">
            {/* Grid Line Helpers */}
            <line
              x1={padding.left}
              y1={getY(minVal)}
              x2={width - padding.right}
              y2={getY(minVal)}
              stroke="#27272a"
              strokeDasharray="2 3"
              strokeWidth="1"
            />
            <line
              x1={padding.left}
              y1={getY(maxVal)}
              x2={width - padding.right}
              y2={getY(maxVal)}
              stroke="#27272a"
              strokeDasharray="2 3"
              strokeWidth="1"
            />

            {/* Y Axes Labels */}
            <text x={padding.left - 8} y={getY(minVal) + 3} textAnchor="end" className="fill-zinc-600 font-mono text-[9px] font-semibold">
              {minVal}
            </text>
            <text x={padding.left - 8} y={getY(maxVal) + 3} textAnchor="end" className="fill-zinc-600 font-mono text-[9px] font-semibold">
              {maxVal}
            </text>

            {/* Polyline path */}
            {dataPoints.length > 1 && (
              <polyline fill="none" stroke="#6366f1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={pointsStr} />
            )}

            {/* Path glow backdrop */}
            {dataPoints.length > 1 && (
              <polyline fill="none" stroke="#6366f1" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.12" points={pointsStr} />
            )}

            {/* Nodes/Dots on graph */}
            {dataPoints.map((d, index) => {
              const cx = getX(d.step);
              const cy = getY(d.val);
              const isCurrentStepNode = d.step === activeStepIdx;

              return (
                <g key={d.step}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isCurrentStepNode ? "5" : "3.5"}
                    className={`${isCurrentStepNode ? "fill-emerald-400 stroke-emerald-900" : "fill-indigo-400 stroke-zinc-950"} stroke-[1.5] cursor-pointer`}
                  />
                  {isCurrentStepNode && (
                    <g>
                      {/* Floating Indicator Tooltip over node */}
                      <rect
                        x={cx - 24}
                        y={cy - 24}
                        width="48"
                        height="16"
                        rx="4"
                        className="fill-zinc-900 stroke-zinc-800"
                        strokeWidth="1"
                      />
                      <text x={cx} y={cy - 13} textAnchor="middle" className="fill-emerald-400 font-mono text-[9px] font-bold">
                        {d.val}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* X-Axis rule */}
            <line
              x1={padding.left}
              y1={height - padding.bottom}
              x2={width - padding.right}
              y2={height - padding.bottom}
              stroke="#3f3f46"
              strokeWidth="1"
            />
            {/* Legend label */}
            <text x={width - padding.right} y={height - 5} textAnchor="end" className="fill-zinc-600 font-mono text-[8px] uppercase tracking-wider">
              Step Index
            </text>
            <text x={padding.left} y={height - 5} textAnchor="start" className="fill-zinc-600 font-mono text-[8px] uppercase tracking-wider">
              S0
            </text>
          </svg>
        </div>
      </div>
    );
  };

  const hasVariables = Object.keys(variablesSnapshot).length > 0;

  return (
    <div className="flex flex-col gap-5 h-full">
      
      {/* 1. Explanatory Sub-Banner */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeStepIdx}
          initial={{ opacity: 0, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -3 }}
          transition={{ duration: 0.18 }}
          className="bg-indigo-950/20 border border-indigo-900/30 p-4 rounded-xl flex items-start gap-3 shadow-sm"
        >
          <div className="bg-indigo-900/40 p-1.5 rounded-lg border border-indigo-800/40 mt-0.5 text-indigo-400 select-none">
            <CornerDownRight size={14} className="stroke-[2.5]" />
          </div>
          <div className="flex-1 flex flex-col gap-0.5 font-sans">
            <div className="text-[10px] text-indigo-400 font-semibold uppercase tracking-wider font-mono">
              Step {activeStepIdx + 1} 해설 리포트
            </div>
            <p className="text-zinc-200 text-xs leading-relaxed font-semibold">
              {currentStep.explanation}
            </p>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* 2. Physical Memory Storage cells */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Database className="text-zinc-400" size={14} />
            <span className="font-sans text-xs font-semibold text-zinc-300">
              가상 세그먼트 메모리 (Variables Scope)
            </span>
          </div>
          <span className="flex items-center gap-1 font-mono text-[10px] text-zinc-555 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-850">
            <Binary size={11} />
            <span>Scope: __main__</span>
          </span>
        </div>

        {!hasVariables ? (
          <div className="border border-zinc-850 rounded-xl p-6 flex flex-col items-center justify-center text-center bg-zinc-950/40 text-zinc-600 font-sans text-xs">
            <span>아직 바인딩된 로컬 변수가 메모리에 존재하지 않습니다.</span>
            <span className="text-[10px] text-zinc-700 mt-1">대입 연산('x = 1') 또는 for문이 돌기 시작하면 여기에 생성됩니다.</span>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {Object.keys(variablesSnapshot).map(name => {
              const value = variablesSnapshot[name];
              const isTarget = currentStep.targetVariable === name;
              return renderMemoryCell(name, value, isTarget);
            })}
          </div>
        )}
      </div>

      {/* 3. Trend Visualizer Chart */}
      {numericVars.length > 0 && renderTrendChart()}

      {/* 4. Deep Tech Terminal */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Terminal className="text-zinc-400" size={14} />
            <span className="font-sans text-xs font-semibold text-zinc-300">
              컴파일 콘솔 터미널 (stdout)
            </span>
          </div>
          <span className="text-[10px] font-mono font-semibold text-rose-500 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 block animate-pulse" />
            <span>python3 main.py</span>
          </span>
        </div>

        <div className="bg-zinc-950 text-emerald-400 font-mono text-xs p-4 rounded-xl border border-zinc-855 min-h-[140px] max-h-[220px] overflow-y-auto space-y-1 select-text shadow-inner">
          {currentStep.stdout ? (
            currentStep.stdout.split("\n").map((line, idx) => (
              <div key={idx} className="leading-5 whitespace-pre-wrap flex gap-2">
                <span className="text-zinc-750 select-none">₩</span>
                <span className="text-zinc-100 font-semibold">{line}</span>
              </div>
            ))
          ) : (
            <div className="text-zinc-700 flex items-center justify-center h-20 font-sans text-xs select-none">
              <span>(표준 콘솔 출력이 생성되지 않았습니다)</span>
            </div>
          )}
          {activeStepIdx === allSteps.length - 1 && (
            <div className="pt-2 text-indigo-400 text-[10px] font-semibold border-t border-zinc-900 mt-2 select-none">
              {`❯❯ [Process completed with exit code 0]`}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
