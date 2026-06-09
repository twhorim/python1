/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Sliders, ListPlus, Wand2, RefreshCcw } from "lucide-react";

interface LoopBuilderProps {
  onApplyCode: (constructedCode: string) => void;
}

export default function LoopBuilder({ onApplyCode }: LoopBuilderProps) {
  const [loopType, setLoopType] = useState<"range" | "list">("range");
  
  // Range Variables
  const [rangeStart, setRangeStart] = useState<number>(0);
  const [rangeStop, setRangeStop] = useState<number>(5);
  const [rangeStep, setRangeStep] = useState<number>(1);
  const [sumLoop, setSumLoop] = useState<boolean>(true);

  // List Variables
  const [listVarName, setListVarName] = useState<string>("animals");
  const [listItemsRaw, setListItemsRaw] = useState<string>("cat, dog, lion, tiger");
  const [printWithLength, setPrintWithLength] = useState<boolean>(false);

  // Generated code state
  const [generatedCode, setGeneratedCode] = useState<string>("");

  useEffect(() => {
    let codeStr = "";
    if (loopType === "range") {
      let rangeExpr = "";
      if (rangeStart === 0 && rangeStep === 1) {
        rangeExpr = `range(${rangeStop})`;
      } else if (rangeStep === 1) {
        rangeExpr = `range(${rangeStart}, ${rangeStop})`;
      } else {
        rangeExpr = `range(${rangeStart}, ${rangeStop}, ${rangeStep})`;
      }

      if (sumLoop) {
        codeStr = `total = 0\nfor i in ${rangeExpr}:\n    total += i\n    print(f"현재 인덱스 i: {i}, 누적합계 total: {total}")\nprint(f"최종 합계: {total}")`;
      } else {
        codeStr = `for i in ${rangeExpr}:\n    square = i * i\n    print(f"숫자: {i}, 제곱수: {square}")`;
      }
    } else {
      const parsedItems = listItemsRaw
        .split(",")
        .map(x => x.trim())
        .filter(x => x.length > 0)
        .map(x => `"${x}"`);
      
      const arrayStr = `[${parsedItems.join(", ")}]`;
      const iteratorVar = listVarName.endsWith("s") ? listVarName.slice(0, -1) : "item";

      codeStr = `${listVarName} = ${arrayStr}\n\nfor ${iteratorVar} in ${listVarName}:\n`;
      if (printWithLength) {
        codeStr += `    length = len(${iteratorVar})\n    print(f"단어: {${iteratorVar}}, 글자수: {length}")`;
      } else {
        codeStr += `    print(f"순회 아이템: {${iteratorVar}}")\n    item_upper = ${iteratorVar}.upper() # 에뮬레이터에서 대문자로 변환됩니다`;
      }
    }
    setGeneratedCode(codeStr);
  }, [loopType, rangeStart, rangeStop, rangeStep, sumLoop, listVarName, listItemsRaw, printWithLength]);

  const handleApply = () => {
    onApplyCode(generatedCode);
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 shadow-lg">
      <div className="flex items-center gap-2 mb-4">
        <Wand2 className="text-emerald-400" size={18} />
        <h3 className="font-sans font-semibold text-sm text-zinc-100">AI & 대화형 반복문 코드 조립기</h3>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-950 rounded-lg mb-4 text-xs font-sans">
        <button
          onClick={() => setLoopType("range")}
          className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-md transition-all cursor-pointer ${
            loopType === "range"
              ? "bg-zinc-800 text-zinc-100 shadow-sm font-medium"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <Sliders size={13} />
          <span>숫자 수열 (range)</span>
        </button>
        <button
          onClick={() => setLoopType("list")}
          className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-md transition-all cursor-pointer ${
            loopType === "list"
              ? "bg-zinc-800 text-zinc-100 shadow-sm font-medium"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <ListPlus size={13} />
          <span>리스트 순회 (List)</span>
        </button>
      </div>

      {/* Inputs Section */}
      <div className="space-y-4 mb-5 text-xs font-sans">
        {loopType === "range" ? (
          <div className="space-y-3.5">
            {/* Range Start */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-zinc-400 font-medium">
                <span>시작값 (start)</span>
                <span className="text-emerald-400 font-bold font-mono">{rangeStart}</span>
              </div>
              <input
                type="range"
                min="0"
                max="10"
                value={rangeStart}
                onChange={e => setRangeStart(parseInt(e.target.value))}
                className="w-full accent-emerald-500 bg-zinc-800 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            {/* Range Stop */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-zinc-400 font-medium">
                <span>종료값 (stop - 포함되지 않음)</span>
                <span className="text-emerald-400 font-bold font-mono">{rangeStop}</span>
              </div>
              <input
                type="range"
                min="1"
                max="15"
                value={rangeStop}
                onChange={e => setRangeStop(Math.max(rangeStart + 1, parseInt(e.target.value)))}
                className="w-full accent-emerald-500 bg-zinc-800 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            {/* Range Step */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-zinc-400 font-medium">
                <span>증감 크기 (step)</span>
                <span className="text-emerald-400 font-bold font-mono">{rangeStep}</span>
              </div>
              <input
                type="range"
                min="1"
                max="5"
                value={rangeStep}
                onChange={e => setRangeStep(parseInt(e.target.value))}
                className="w-full accent-emerald-500 bg-zinc-800 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            {/* Option Checkbox */}
            <div className="flex items-center gap-2 p-2.5 bg-zinc-950/40 rounded-lg border border-zinc-850">
              <input
                type="checkbox"
                id="sumLoop"
                checked={sumLoop}
                onChange={e => setSumLoop(e.target.checked)}
                className="accent-emerald-500 w-4 h-4 rounded cursor-pointer"
              />
              <label htmlFor="sumLoop" className="text-zinc-300 select-none cursor-pointer font-medium">
                누적합 구하기 알고리즘 포함 (total += i)
              </label>
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {/* List Variable Name */}
            <div className="flex flex-col gap-1.5">
              <label className="text-zinc-400 font-medium font-sans">파이썬 리스트 변수명</label>
              <input
                type="text"
                value={listVarName}
                onChange={e => setListVarName(e.target.value.replace(/[^a-zA-Z_0-9]/g, ""))}
                placeholder="예: animals, items"
                className="w-full bg-zinc-950 border border-zinc-800 outline-none text-zinc-200 px-3 py-2 rounded-lg font-mono focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-all font-semibold"
              />
            </div>

            {/* List Item Input */}
            <div className="flex flex-col gap-1.5">
              <label className="text-zinc-400 font-medium font-sans">리스트 원소들 (쉼표로 구분)</label>
              <input
                type="text"
                value={listItemsRaw}
                onChange={e => setListItemsRaw(e.target.value)}
                placeholder="cat, dog, lion"
                className="w-full bg-zinc-950 border border-zinc-800 outline-none text-zinc-200 px-3 py-2 rounded-lg font-mono focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-all"
              />
            </div>

            {/* List length option */}
            <div className="flex items-center gap-2 p-2.5 bg-zinc-950/40 rounded-lg border border-zinc-850">
              <input
                type="checkbox"
                id="printLength"
                checked={printWithLength}
                onChange={e => setPrintWithLength(e.target.checked)}
                className="accent-emerald-500 w-4 h-4 rounded cursor-pointer"
              />
              <label htmlFor="printLength" className="text-zinc-300 select-none cursor-pointer font-medium">
                단어 길이 구하기 적용 (len() 내장 함수 사용)
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Preview Segment code block */}
      <div className="bg-zinc-950 rounded-lg border border-zinc-855 overflow-hidden p-3.5 mb-4 max-h-40 overflow-y-auto">
        <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider mb-1">미리보기</div>
        <pre className="font-mono text-xs text-zinc-300 leading-relaxed max-w-full overflow-x-auto select-all">
          {generatedCode}
        </pre>
      </div>

      {/* Apply Button */}
      <button
        onClick={handleApply}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-sans text-xs font-semibold cursor-pointer transition-all shadow-md hover:shadow-indigo-505/25"
      >
        <RefreshCcw size={13} />
        <span>위 코드를 에디터에 자동 전송하기</span>
      </button>
    </div>
  );
}
