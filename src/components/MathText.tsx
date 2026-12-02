import React from 'react';
import katex from 'katex';

// 台灣高中課本與大考中心標準數學符號（單邊可伸縮魚叉向量、斜平行符號）
const TW_MATH_MACROS: Record<string, string> = {
  '\\vec': '\\overrightharpoon',
  '\\overrightarrow': '\\overrightharpoon',
  '\\parallel': '\\mathrel{/\\mkern-4mu/}'
};

interface MathFormulaProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

export const MathFormula: React.FC<MathFormulaProps> = ({
  latex,
  displayMode = false,
  className = ''
}) => {
  const html = React.useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        strict: 'ignore',
        macros: { ...TW_MATH_MACROS }
      });
    } catch {
      return latex;
    }
  }, [latex, displayMode]);

  return (
    <span
      className={`math-formula ${displayMode ? 'math-display' : 'math-inline'} ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

interface MathTextProps {
  text: string;
  className?: string;
  blankSlot?: React.ReactNode;
}

/**
 * 解析包含 $...$ 行內數學式、$$...$$ 獨立數學式以及 {{blank}} 填空佔位符的中文數學文本
 */
export const MathText: React.FC<MathTextProps> = ({ text, className = '', blankSlot }) => {
  const segments = React.useMemo(() => {
    // 先依 {{blank}} 切割，再依 $$...$$ 與 $...$ 切割
    const tokens: Array<{ type: 'text' | 'inline' | 'display' | 'blank'; value: string }> = [];
    const regex = /(\{\{blank\}\}|\$\$[\s\S]+?\$\$|\$(?:\\.|[^$\\])+\$)/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) });
      }
      const raw = match[0];
      if (raw === '{{blank}}') {
        tokens.push({ type: 'blank', value: raw });
      } else if (raw.startsWith('$$') && raw.endsWith('$$')) {
        tokens.push({ type: 'display', value: raw.slice(2, -2) });
      } else if (raw.startsWith('$') && raw.endsWith('$')) {
        tokens.push({ type: 'inline', value: raw.slice(1, -1) });
      }
      lastIndex = regex.lastIndex;
    }

    if (lastIndex < text.length) {
      tokens.push({ type: 'text', value: text.slice(lastIndex) });
    }
    return tokens;
  }, [text]);

  return (
    <span className={`math-text ${className}`}>
      {segments.map((seg, idx) => {
        if (seg.type === 'text') {
          return <React.Fragment key={idx}>{seg.value}</React.Fragment>;
        }
        if (seg.type === 'blank') {
          return (
            <React.Fragment key={idx}>
              {blankSlot ?? <span className="cloze-blank">＿＿＿＿</span>}
            </React.Fragment>
          );
        }
        return (
          <MathFormula
            key={idx}
            latex={seg.value}
            displayMode={seg.type === 'display'}
          />
        );
      })}
    </span>
  );
};
