import React, { useRef, useState } from 'react';
import {
  BookOpen,
  Download,
  Layers,
  Moon,
  RotateCcw,
  Save,
  Skull,
  Sparkles,
  Sun,
  Swords,
  Upload,
  X
} from 'lucide-react';
import { BOOKS_BY_ID, curriculumData, READY_BOOKS } from './data/books';
import { ReadyBookId, TabId } from './types';
import { useStudyProgress } from './hooks/useStudyProgress';
import { UnitsView } from './components/UnitsView';
import { StudyListView } from './components/StudyListView';
import { QuizView } from './components/QuizView';
import { FlashcardView } from './components/FlashcardView';

const ACTIVE_BOOK_STORAGE_KEY = 'math_reaper_active_book_v1';

function loadInitialBookId(): ReadyBookId {
  try {
    const saved = window.localStorage.getItem(ACTIVE_BOOK_STORAGE_KEY);
    if (saved === 'math1' || saved === 'math2' || saved === 'math_jia_1') {
      return saved;
    }
  } catch {
    // 忽略隱私模式或禁用儲存空間的例外
  }
  return 'math2';
}

export const App: React.FC = () => {
  const [activeBookId, setActiveBookId] = useState<ReadyBookId>(loadInitialBookId);
  const [activeTab, setActiveTab] = useState<TabId>('units');
  const [listUnitFilter, setListUnitFilter] = useState<number | 'all'>('all');
  const [flashcardUnitFilter, setFlashcardUnitFilter] = useState<number | 'all'>('all');
  const [quizScope, setQuizScope] = useState<string>('all');
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeBook = BOOKS_BY_ID[activeBookId];

  const {
    store,
    getRecord,
    toggleStar,
    setMastery,
    saveNote,
    recordQuizResult,
    toggleTheme,
    resetProgress,
    exportProgressJson,
    importProgressJson
  } = useStudyProgress();

  const handleSelectBook = (nextBookId: ReadyBookId) => {
    if (nextBookId === activeBookId) return;
    setActiveBookId(nextBookId);
    setListUnitFilter('all');
    setFlashcardUnitFilter('all');
    setQuizScope('all');
    try {
      window.localStorage.setItem(ACTIVE_BOOK_STORAGE_KEY, nextBookId);
    } catch {
      // 忽略儲存例外
    }
  };

  const handleOpenUnitList = (unitNumber: number | 'all') => {
    setListUnitFilter(unitNumber);
    setActiveTab('list');
  };

  const handleStartUnitQuiz = (scope: string) => {
    setQuizScope(scope);
    setActiveTab('quiz');
  };

  const handleStartUnitFlashcard = (unitNumber: number | 'all') => {
    setFlashcardUnitFilter(unitNumber);
    setActiveTab('flashcard');
  };

  const handleReset = () => {
    if (window.confirm('確定要清除所有學習進度、星號收藏與個人筆記嗎？')) {
      resetProgress();
      setBackupNotice('已清除全部學習進度。');
    }
  };

  const handleDownloadBackup = () => {
    const content = exportProgressJson();
    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `math-reaper-backup-${stamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice('已下載學習進度備份檔（JSON）。');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importProgressJson(text);
    setBackupNotice(res.message);
    e.target.value = '';
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand" onClick={() => setActiveTab('units')}>
          <div className="brand-icon">
            <Skull size={19} />
          </div>
          <div>
            <h1>死神數學</h1>
            <span className="brand-sub">
              {activeBook.title} 全 {activeBook.units.length} 單元・{activeBook.concepts.length} 則觀念
            </span>
          </div>
        </div>

        <div className="header-actions">
          <button
            className="icon-btn"
            onClick={() => {
              setBackupNotice(null);
              setShowBackupModal(true);
            }}
            title="學習紀錄備份／還原"
            aria-label="學習紀錄備份與還原"
          >
            <Save size={17} />
          </button>
          <button
            className="icon-btn"
            onClick={toggleTheme}
            title={store.theme === 'dark' ? '切換亮色筆記模式' : '切換暗黑死神模式'}
            aria-label="切換主題"
          >
            {store.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </header>

      {/* 全域一鍵切換冊別列 */}
      <div className="book-switcher-bar" role="tablist" aria-label="切換高中數學冊別">
        {READY_BOOKS.map((book) => {
          const isActive = book.id === activeBook.id;
          return (
            <button
              key={book.id}
              role="tab"
              aria-selected={isActive}
              className={`book-tab-btn ${isActive ? 'active' : ''}`}
              onClick={() => handleSelectBook(book.id)}
            >
              <span className="book-tab-name">{book.shortTitle}</span>
              <span className="book-tab-count">{book.concepts.length} 則</span>
            </button>
          );
        })}
      </div>

      <main className="app-main">
        {activeTab === 'units' && (
          <UnitsView
            activeBook={activeBook}
            curriculum={curriculumData}
            getRecord={getRecord}
            totalQuizAnswered={store.totalQuizAnswered}
            totalQuizCorrect={store.totalQuizCorrect}
            onOpenUnitList={handleOpenUnitList}
            onStartUnitQuiz={handleStartUnitQuiz}
            onStartUnitFlashcard={handleStartUnitFlashcard}
          />
        )}

        {activeTab === 'list' && (
          <StudyListView
            key={activeBook.id}
            concepts={activeBook.concepts}
            units={activeBook.units}
            initialUnitFilter={listUnitFilter}
            getRecord={getRecord}
            onToggleStar={toggleStar}
            onSetMastery={setMastery}
            onSaveNote={saveNote}
          />
        )}

        {activeTab === 'quiz' && (
          <QuizView
            key={activeBook.id}
            concepts={activeBook.concepts}
            units={activeBook.units}
            examPresets={activeBook.examPresets}
            initialScope={quizScope}
            getRecord={getRecord}
            onRecordResult={recordQuizResult}
          />
        )}

        {activeTab === 'flashcard' && (
          <FlashcardView
            key={activeBook.id}
            concepts={activeBook.concepts}
            units={activeBook.units}
            initialUnitFilter={flashcardUnitFilter}
            getRecord={getRecord}
            onToggleStar={toggleStar}
            onSetMastery={setMastery}
          />
        )}
      </main>

      {showBackupModal && (
        <div className="modal-backdrop" onClick={() => setShowBackupModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3>學習紀錄備份與管理</h3>
                <p className="modal-sub">進度與個人筆記儲存在本機瀏覽器，可隨時匯出備份</p>
              </div>
              <button className="icon-btn" onClick={() => setShowBackupModal(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className="backup-actions">
                <button className="primary-btn full-width" onClick={handleDownloadBackup}>
                  <Download size={16} />
                  <span>匯出學習紀錄（下載 .json 備份檔）</span>
                </button>
                <button
                  className="secondary-btn full-width"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={16} />
                  <span>匯入備份檔還原進度</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  style={{ display: 'none' }}
                  onChange={handleImportFile}
                />
                <button className="ghost-btn danger-ghost" onClick={handleReset}>
                  <RotateCcw size={15} />
                  <span>清除全部學習進度與筆記</span>
                </button>
              </div>
              {backupNotice && <div className="backup-notice">{backupNotice}</div>}
            </div>
          </div>
        </div>
      )}

      <nav className="bottom-nav" aria-label="主導覽列">
        <button
          className={`nav-item ${activeTab === 'units' ? 'active' : ''}`}
          onClick={() => setActiveTab('units')}
        >
          <Layers size={20} />
          <span>單元庫</span>
        </button>
        <button
          className={`nav-item ${activeTab === 'list' ? 'active' : ''}`}
          onClick={() => setActiveTab('list')}
        >
          <BookOpen size={20} />
          <span>背誦清單</span>
        </button>
        <button
          className={`nav-item ${activeTab === 'quiz' ? 'active' : ''}`}
          onClick={() => setActiveTab('quiz')}
        >
          <Swords size={20} />
          <span>死神測驗</span>
        </button>
        <button
          className={`nav-item ${activeTab === 'flashcard' ? 'active' : ''}`}
          onClick={() => setActiveTab('flashcard')}
        >
          <Sparkles size={20} />
          <span>閃卡快刷</span>
        </button>
      </nav>
    </div>
  );
};

export default App;
