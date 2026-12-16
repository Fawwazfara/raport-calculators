"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpDown,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clipboard,
  Download,
  FileSpreadsheet,
  Grid3X3,
  Info,
  ListChecks,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Settings2,
  Table2,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

type Student = {
  id: string;
  name: string;
};

type Subject = {
  id: string;
  name: string;
};

type ScoreMap = Record<string, string>;

type StoredData = {
  classTitle: string;
  kkm: number;
  students: Student[];
  subjects: Subject[];
  scores: ScoreMap;
};

type ScoreStatus = "empty" | "invalid" | "valid";
type MainTab = "input" | "rekap" | "atur";
type InputMode = "per-santri" | "per-mapel" | "tabel";
type RekapViewMode = "kartu" | "tabel";
type SortKey = "index" | "name" | "total" | "average";
type SortDirection = "asc" | "desc";

type StudentResult = {
  index: number;
  student: Student;
  values: number[];
  total: number;
  average: number | null;
  filled: number;
  complete: boolean;
};

type SubjectResult = {
  index: number;
  subject: Subject;
  values: number[];
  filled: number;
  total: number;
  average: number | null;
};

const STORAGE_KEY_V2 = "nilai-raport-data-v2";
const STORAGE_KEY_V1 = "nilai-raport-data-v1";
const DEFAULT_CLASS_TITLE = "Kelas II PAS Semester I 2026";
const DEFAULT_KKM = 75;
const DEFAULT_STUDENT_COUNT = 33;

const DEFAULT_SUBJECT_NAMES = [
  "IQRO",
  "DH",
  "BS",
  "SP",
  "IMLA",
  "MEWARNAI",
  "B.ARAB",
  "ALQ",
  "HADITS",
  "AKIDAH",
  "AKHLAK",
  "FIQIH",
  "SKI",
  "SOLAT",
  "WUDU",
];

function createDefaultSubjects(): Subject[] {
  return DEFAULT_SUBJECT_NAMES.map((name, index) => ({
    id: `subject-${index + 1}`,
    name,
  }));
}

function createDefaultStudents(): Student[] {
  return Array.from({ length: DEFAULT_STUDENT_COUNT }, (_, index) => ({
    id: `student-${index + 1}`,
    name: `Santri ${String(index + 1).padStart(2, "0")}`,
  }));
}

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function scoreKey(studentId: string, subjectId: string) {
  return `${studentId}:${subjectId}`;
}

function getScoreStatus(value: string | undefined): ScoreStatus {
  const normalized = value?.trim().replace(",", ".") ?? "";
  if (!normalized) {
    return "empty";
  }

  const numericValue = Number(normalized);
  if (!Number.isFinite(numericValue) || numericValue < 0 || numericValue > 100) {
    return "invalid";
  }

  return "valid";
}

function getValidScore(value: string | undefined): number | null {
  if (getScoreStatus(value) !== "valid") {
    return null;
  }

  return Number(value?.trim().replace(",", "."));
}

function formatTotal(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatAverage(value: number | null): string {
  if (value === null) {
    return "—";
  }

  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}

function escapeCsv(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

function cleanCell(value: string | number): string {
  return String(value).replace(/[\t\r\n]/g, " ").trim();
}

export default function GradeCalculator() {
  const [classTitle, setClassTitle] = useState(DEFAULT_CLASS_TITLE);
  const [kkm, setKkm] = useState(DEFAULT_KKM);
  const [students, setStudents] = useState<Student[]>(createDefaultStudents);
  const [subjects, setSubjects] = useState<Subject[]>(createDefaultSubjects);
  const [scores, setScores] = useState<ScoreMap>({});

  const [mainTab, setMainTab] = useState<MainTab>("input");
  const [inputMode, setInputMode] = useState<InputMode>("per-santri");
  const [rekapViewMode, setRekapViewMode] = useState<RekapViewMode>("kartu");

  const [selectedStudentId, setSelectedStudentId] = useState<string>("student-1");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("subject-1");
  const [showStudentPicker, setShowStudentPicker] = useState(false);
  const [studentPickerQuery, setStudentPickerQuery] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("index");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [expandedStudentIds, setExpandedStudentIds] = useState<Record<string, boolean>>({});

  const [bulkNamesText, setBulkNamesText] = useState("");
  const [showBulkPaste, setShowBulkPaste] = useState(false);

  const [hydrated, setHydrated] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const subjectInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const studentScoreInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      try {
        const storedV2 = window.localStorage.getItem(STORAGE_KEY_V2);
        if (storedV2) {
          const parsed = JSON.parse(storedV2) as Partial<StoredData>;
          if (
            Array.isArray(parsed.students) &&
            parsed.students.length > 0 &&
            Array.isArray(parsed.subjects) &&
            parsed.subjects.length > 0
          ) {
            setClassTitle(parsed.classTitle?.trim() || DEFAULT_CLASS_TITLE);
            setKkm(typeof parsed.kkm === "number" && parsed.kkm >= 0 ? parsed.kkm : DEFAULT_KKM);
            setStudents(parsed.students);
            setSubjects(parsed.subjects);
            setScores(parsed.scores ?? {});
            setSelectedStudentId(parsed.students[0].id);
            setSelectedSubjectId(parsed.subjects[0].id);
            setHydrated(true);
            return;
          }
        }

        const storedV1 = window.localStorage.getItem(STORAGE_KEY_V1);
        if (storedV1) {
          const parsedV1 = JSON.parse(storedV1) as Partial<StoredData>;
          const hasV1Scores = parsedV1.scores && Object.keys(parsedV1.scores).length > 0;
          if (
            hasV1Scores &&
            Array.isArray(parsedV1.students) &&
            parsedV1.students.length > 0 &&
            Array.isArray(parsedV1.subjects) &&
            parsedV1.subjects.length > 0
          ) {
            setStudents(parsedV1.students);
            setSubjects(parsedV1.subjects);
            setScores(parsedV1.scores ?? {});
            setSelectedStudentId(parsedV1.students[0].id);
            setSelectedSubjectId(parsedV1.subjects[0].id);
          }
        }
      } catch {
        setNotice("Data sebelumnya tidak dapat dimuat. Dimulai dengan format baru.");
      } finally {
        setHydrated(true);
      }
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    try {
      const dataToSave: StoredData = {
        classTitle,
        kkm,
        students,
        subjects,
        scores,
      };
      window.localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(dataToSave));
    } catch {
      return;
    }
  }, [classTitle, hydrated, kkm, scores, students, subjects]);

  useEffect(() => {
    if (!notice) {
      return;
    }

    const timeoutId = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timeoutId);
  }, [notice]);

  const activeStudentIndex = Math.max(
    0,
    students.findIndex((s) => s.id === selectedStudentId),
  );
  const activeStudent = students[activeStudentIndex] ?? students[0];

  const activeSubjectIndex = Math.max(
    0,
    subjects.findIndex((s) => s.id === selectedSubjectId),
  );
  const activeSubject = subjects[activeSubjectIndex] ?? subjects[0];

  const studentResults = useMemo<StudentResult[]>(() => {
    return students.map((student, index) => {
      const values = subjects
        .map((subject) => getValidScore(scores[scoreKey(student.id, subject.id)]))
        .filter((value): value is number => value !== null);
      const total = values.reduce((sum, value) => sum + value, 0);

      return {
        index,
        student,
        values,
        total,
        average: values.length > 0 ? total / values.length : null,
        filled: values.length,
        complete: subjects.length > 0 && values.length === subjects.length,
      };
    });
  }, [scores, students, subjects]);

  const subjectResults = useMemo<SubjectResult[]>(() => {
    return subjects.map((subject, index) => {
      const values = students
        .map((student) => getValidScore(scores[scoreKey(student.id, subject.id)]))
        .filter((value): value is number => value !== null);
      const total = values.reduce((sum, value) => sum + value, 0);

      return {
        index,
        subject,
        values,
        filled: values.length,
        total,
        average: values.length > 0 ? total / values.length : null,
      };
    });
  }, [scores, students, subjects]);

  const activeStudentResult = studentResults[activeStudentIndex] ?? studentResults[0];
  const activeSubjectResult = subjectResults[activeSubjectIndex] ?? subjectResults[0];

  const totalScore = useMemo(
    () => studentResults.reduce((sum, result) => sum + result.total, 0),
    [studentResults],
  );

  const totalFilledScores = useMemo(
    () => studentResults.reduce((sum, result) => sum + result.filled, 0),
    [studentResults],
  );

  const classAverage = totalFilledScores > 0 ? totalScore / totalFilledScores : null;
  const completeStudents = studentResults.filter((result) => result.complete).length;
  const totalPossibleScores = students.length * subjects.length;
  const overallCompletion =
    totalPossibleScores > 0 ? (totalFilledScores / totalPossibleScores) * 100 : 0;

  const topStudent = useMemo(() => {
    const withAverage = studentResults.filter((r) => r.average !== null);
    if (withAverage.length === 0) return null;
    return withAverage.reduce((best, curr) =>
      (curr.average ?? 0) > (best.average ?? 0) ? curr : best,
    );
  }, [studentResults]);

  const filteredAndSortedResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = query
      ? studentResults.filter((r) => r.student.name.toLowerCase().includes(query))
      : studentResults;

    return [...filtered].sort((first, second) => {
      let comparison = 0;

      if (sortKey === "index") {
        comparison = first.index - second.index;
      } else if (sortKey === "name") {
        comparison = first.student.name.localeCompare(second.student.name, "id");
      } else if (sortKey === "total") {
        comparison = first.total - second.total;
      } else {
        comparison =
          (first.average ?? Number.NEGATIVE_INFINITY) -
          (second.average ?? Number.NEGATIVE_INFINITY);
      }

      if (comparison === 0) {
        return first.index - second.index;
      }

      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [searchQuery, sortDirection, sortKey, studentResults]);

  const pickerStudents = useMemo(() => {
    const query = studentPickerQuery.trim().toLowerCase();
    if (!query) return studentResults;
    return studentResults.filter(
      (r) =>
        r.student.name.toLowerCase().includes(query) ||
        String(r.index + 1).includes(query),
    );
  }, [studentPickerQuery, studentResults]);

  function updateScore(studentId: string, subjectId: string, value: string) {
    setScores((currentScores) => {
      const nextScores = { ...currentScores };
      const key = scoreKey(studentId, subjectId);

      if (value.trim() === "") {
        delete nextScores[key];
      } else {
        nextScores[key] = value;
      }

      return nextScores;
    });
  }

  function updateStudentName(studentId: string, name: string) {
    setStudents((currentStudents) =>
      currentStudents.map((student) =>
        student.id === studentId ? { ...student, name } : student,
      ),
    );
  }

  function updateSubjectName(subjectId: string, name: string) {
    setSubjects((currentSubjects) =>
      currentSubjects.map((subject) =>
        subject.id === subjectId ? { ...subject, name } : subject,
      ),
    );
  }

  function goToStudentOffset(offset: number) {
    const nextIndex = activeStudentIndex + offset;
    if (nextIndex >= 0 && nextIndex < students.length) {
      setSelectedStudentId(students[nextIndex].id);
    }
  }

  function goToSubjectOffset(offset: number) {
    const nextIndex = activeSubjectIndex + offset;
    if (nextIndex >= 0 && nextIndex < subjects.length) {
      setSelectedSubjectId(subjects[nextIndex].id);
    }
  }

  function handlePerSantriKeyDown(
    event: React.KeyboardEvent<HTMLInputElement>,
    subjectIndex: number,
  ) {
    if (event.key !== "Enter") return;
    event.preventDefault();

    if (subjectIndex < subjects.length - 1) {
      subjectInputRefs.current[subjectIndex + 1]?.focus();
      subjectInputRefs.current[subjectIndex + 1]?.select();
    } else if (activeStudentIndex < students.length - 1) {
      setSelectedStudentId(students[activeStudentIndex + 1].id);
      window.setTimeout(() => {
        subjectInputRefs.current[0]?.focus();
        subjectInputRefs.current[0]?.select();
      }, 30);
    }
  }

  function handlePerMapelKeyDown(
    event: React.KeyboardEvent<HTMLInputElement>,
    studentIndex: number,
  ) {
    if (event.key !== "Enter") return;
    event.preventDefault();

    if (studentIndex < students.length - 1) {
      studentScoreInputRefs.current[studentIndex + 1]?.focus();
      studentScoreInputRefs.current[studentIndex + 1]?.select();
    }
  }

  function addStudent() {
    const newStudent: Student = {
      id: createId("student"),
      name: `Santri ${String(students.length + 1).padStart(2, "0")}`,
    };
    setStudents((current) => [...current, newStudent]);
    setNotice("Santri baru ditambahkan.");
  }

  function removeStudent(student: Student) {
    if (students.length <= 1) {
      setNotice("Minimal harus ada satu santri.");
      return;
    }

    if (!window.confirm(`Hapus ${student.name || "santri ini"} dari daftar?`)) {
      return;
    }

    const nextStudents = students.filter((s) => s.id !== student.id);
    setStudents(nextStudents);
    setScores((currentScores) => {
      const nextScores = { ...currentScores };
      subjects.forEach((subject) => {
        delete nextScores[scoreKey(student.id, subject.id)];
      });
      return nextScores;
    });

    if (selectedStudentId === student.id) {
      setSelectedStudentId(nextStudents[0].id);
    }
    setNotice("Santri dihapus.");
  }

  function addSubject() {
    const newSubject: Subject = {
      id: createId("subject"),
      name: `MAPEL ${subjects.length + 1}`,
    };
    setSubjects((current) => [...current, newSubject]);
    setNotice("Mata pelajaran baru ditambahkan.");
  }

  function removeSubject(subject: Subject) {
    if (subjects.length <= 1) {
      setNotice("Minimal harus ada satu mata pelajaran.");
      return;
    }

    if (!window.confirm(`Hapus ${subject.name || "mata pelajaran ini"}?`)) {
      return;
    }

    const nextSubjects = subjects.filter((s) => s.id !== subject.id);
    setSubjects(nextSubjects);
    setScores((currentScores) => {
      const nextScores = { ...currentScores };
      students.forEach((student) => {
        delete nextScores[scoreKey(student.id, subject.id)];
      });
      return nextScores;
    });

    if (selectedSubjectId === subject.id) {
      setSelectedSubjectId(nextSubjects[0].id);
    }
    setNotice("Mata pelajaran dihapus.");
  }

  function applyBulkStudentNames() {
    const lines = bulkNamesText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      setNotice("Tempel minimal satu nama santri (satu nama per baris).");
      return;
    }

    const updatedStudents: Student[] = lines.map((name, index) => {
      const existing = students[index];
      return {
        id: existing ? existing.id : createId("student"),
        name,
      };
    });

    setStudents(updatedStudents);
    if (!updatedStudents.some((s) => s.id === selectedStudentId)) {
      setSelectedStudentId(updatedStudents[0].id);
    }
    setShowBulkPaste(false);
    setBulkNamesText("");
    setNotice(`${updatedStudents.length} nama santri berhasil diterapkan.`);
  }

  function resetToStandardSubjects() {
    if (
      !window.confirm(
        "Kembalikan daftar mata pelajaran ke 15 mapel standar (IQRO s.d. WUDU)?",
      )
    ) {
      return;
    }

    const standard = createDefaultSubjects();
    setSubjects(standard);
    setSelectedSubjectId(standard[0].id);
    setNotice("15 mata pelajaran standar diterapkan.");
  }

  function clearScoresOnly() {
    if (
      !window.confirm(
        "Kosongkan semua nilai saja? Daftar nama santri dan mata pelajaran tetap disimpan.",
      )
    ) {
      return;
    }

    setScores({});
    setNotice("Semua nilai dikosongkan. Nama santri & mapel tetap aman.");
  }

  function resetAllData() {
    if (!window.confirm("Reset semua nama, mapel, dan nilai ke awal?")) {
      return;
    }

    const nextStudents = createDefaultStudents();
    const nextSubjects = createDefaultSubjects();
    setClassTitle(DEFAULT_CLASS_TITLE);
    setKkm(DEFAULT_KKM);
    setStudents(nextStudents);
    setSubjects(nextSubjects);
    setScores({});
    setSelectedStudentId(nextStudents[0].id);
    setSelectedSubjectId(nextSubjects[0].id);
    setNotice("Semua data dikembalikan ke kondisi awal.");
  }

  function toggleSort(nextKey: SortKey) {
    if (sortKey === nextKey) {
      setSortDirection((dir) => (dir === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(nextKey);
    setSortDirection(nextKey === "index" || nextKey === "name" ? "asc" : "desc");
  }

  function toggleExpandedStudent(studentId: string) {
    setExpandedStudentIds((prev) => ({
      ...prev,
      [studentId]: !prev[studentId],
    }));
  }

  function buildExportRows() {
    const headers = [
      "NO",
      "NAMA SANTRI",
      ...subjects.map((subject) => subject.name.trim() || "MAPEL"),
      "JMLH",
      "RATA-RATA",
    ];

    const rows = studentResults.map((result) => [
      result.index + 1,
      result.student.name.trim() || "Tanpa nama",
      ...subjects.map((subject) => {
        const value = scores[scoreKey(result.student.id, subject.id)] ?? "";
        return value.trim() === "" ? "" : value.trim().replace(".", ",");
      }),
      result.filled > 0 ? formatTotal(result.total) : "",
      result.average === null ? "" : formatAverage(result.average),
    ]);

    return [headers, ...rows];
  }

  function buildCsv() {
    return buildExportRows()
      .map((row) => row.map((cell) => escapeCsv(cleanCell(cell))).join(";"))
      .join("\r\n");
  }

  function buildTsv() {
    return buildExportRows()
      .map((row) => row.map((cell) => cleanCell(cell)).join("\t"))
      .join("\n");
  }

  async function copyTable() {
    const tableText = buildTsv();

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(tableText);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = tableText;
        textArea.setAttribute("readonly", "");
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        textArea.remove();
      }
      setNotice("Tabel disalin! Tinggal tempel (Paste) di Excel atau Google Sheets.");
    } catch {
      setNotice("Salin otomatis gagal. Gunakan tombol Unduh CSV.");
    }
  }

  function downloadCsv() {
    const csvContent = `\ufeff${buildCsv()}`;
    const fileBlob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const fileUrl = URL.createObjectURL(fileBlob);
    const downloadLink = document.createElement("a");
    const dateStamp = new Date().toISOString().slice(0, 10);

    downloadLink.href = fileUrl;
    downloadLink.download = `rekap-nilai-${dateStamp}.csv`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    downloadLink.remove();
    window.setTimeout(() => URL.revokeObjectURL(fileUrl), 100);
    setNotice("File CSV berhasil diunduh.");
  }

  function printResults() {
    setNotice("Menyiapkan halaman cetak format rekapitulasi...");
    window.setTimeout(() => window.print(), 100);
  }

  function getScoreBadgeTone(average: number | null) {
    if (average === null) return "neutral";
    if (average < kkm) return "warn";
    if (average >= 85) return "high";
    return "good";
  }

  return (
    <main className="app-page">
      <header className="app-header no-print">
        <div className="app-header-inner">
          <div className="app-header-left">
            <Link className="brand-compact" href="/" aria-label="Kembali ke beranda">
              <ArrowLeft size={18} aria-hidden="true" />
            </Link>
            <div className="header-title-block">
              <strong>{classTitle}</strong>
              <span className="autosave-label">
                <span className="autosave-dot" aria-hidden="true" />
                {hydrated
                  ? `${totalFilledScores}/${totalPossibleScores} nilai tersimpan`
                  : "Memuat data..."}
              </span>
            </div>
          </div>

          <nav className="desktop-nav" aria-label="Menu utama">
            <button
              type="button"
              className={`nav-pill${mainTab === "input" ? " nav-pill-active" : ""}`}
              onClick={() => setMainTab("input")}
            >
              <Grid3X3 size={16} aria-hidden="true" />
              Input Nilai
            </button>
            <button
              type="button"
              className={`nav-pill${mainTab === "rekap" ? " nav-pill-active" : ""}`}
              onClick={() => setMainTab("rekap")}
            >
              <Table2 size={16} aria-hidden="true" />
              Rekap &amp; Ekspor
            </button>
            <button
              type="button"
              className={`nav-pill${mainTab === "atur" ? " nav-pill-active" : ""}`}
              onClick={() => setMainTab("atur")}
            >
              <Settings2 size={16} aria-hidden="true" />
              Atur Kelas
            </button>
          </nav>
        </div>
      </header>

      <div className="app-container no-print">
        {mainTab === "input" ? (
          <section className="tab-panel" aria-label="Input nilai">
            <div className="mode-switcher" role="tablist" aria-label="Cara isi nilai">
              <button
                type="button"
                role="tab"
                aria-selected={inputMode === "per-santri"}
                className={`mode-tab${inputMode === "per-santri" ? " mode-tab-active" : ""}`}
                onClick={() => setInputMode("per-santri")}
              >
                <UserCheck size={16} aria-hidden="true" />
                Per Santri
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={inputMode === "per-mapel"}
                className={`mode-tab${inputMode === "per-mapel" ? " mode-tab-active" : ""}`}
                onClick={() => setInputMode("per-mapel")}
              >
                <BookOpen size={16} aria-hidden="true" />
                Per Mapel
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={inputMode === "tabel"}
                className={`mode-tab${inputMode === "tabel" ? " mode-tab-active" : ""}`}
                onClick={() => setInputMode("tabel")}
              >
                <Table2 size={16} aria-hidden="true" />
                Tabel Lejer
              </button>
            </div>

            {inputMode === "per-santri" && activeStudent ? (
              <div className="per-santri-workspace">
                <div className="student-navigator">
                  <button
                    type="button"
                    className="nav-arrow-btn"
                    onClick={() => goToStudentOffset(-1)}
                    disabled={activeStudentIndex === 0}
                    aria-label="Santri sebelumnya"
                  >
                    <ChevronLeft size={20} aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    className="student-picker-trigger"
                    onClick={() => setShowStudentPicker(true)}
                  >
                    <span className="student-picker-no">
                      No. {activeStudentIndex + 1} dari {students.length}
                    </span>
                    <span className="student-picker-name">
                      <strong>{activeStudent.name.trim() || "Tanpa nama"}</strong>
                      <ChevronDown size={18} aria-hidden="true" />
                    </span>
                  </button>

                  <button
                    type="button"
                    className="nav-arrow-btn"
                    onClick={() => goToStudentOffset(1)}
                    disabled={activeStudentIndex >= students.length - 1}
                    aria-label="Santri berikutnya"
                  >
                    <ChevronRight size={20} aria-hidden="true" />
                  </button>
                </div>

                <div className="santri-live-summary">
                  <div className="santri-name-edit-row">
                    <label className="sr-only" htmlFor="active-student-name">
                      Nama santri aktif
                    </label>
                    <input
                      id="active-student-name"
                      type="text"
                      className="inline-name-input"
                      value={activeStudent.name}
                      onChange={(e) => updateStudentName(activeStudent.id, e.target.value)}
                      placeholder={`Santri ${activeStudentIndex + 1}`}
                    />
                    <span className="filled-badge">
                      {activeStudentResult?.filled ?? 0}/{subjects.length} mapel
                    </span>
                  </div>

                  <div className="live-metrics-row">
                    <div className="live-metric-box live-metric-total">
                      <span>JMLH</span>
                      <strong>
                        {activeStudentResult && activeStudentResult.filled > 0
                          ? formatTotal(activeStudentResult.total)
                          : "0"}
                      </strong>
                    </div>
                    <div
                      className={`live-metric-box live-metric-avg tone-${getScoreBadgeTone(
                        activeStudentResult?.average ?? null,
                      )}`}
                    >
                      <span>RATA-RATA</span>
                      <strong>{formatAverage(activeStudentResult?.average ?? null)}</strong>
                    </div>
                  </div>
                </div>

                <div className="subject-score-grid">
                  {subjects.map((subject, idx) => {
                    const value = scores[scoreKey(activeStudent.id, subject.id)] ?? "";
                    const status = getScoreStatus(value);
                    const numeric = getValidScore(value);
                    const isBelowKkm = numeric !== null && numeric < kkm;

                    return (
                      <div
                        key={subject.id}
                        className={`subject-score-tile${
                          status === "invalid"
                            ? " tile-invalid"
                            : isBelowKkm
                              ? " tile-below-kkm"
                              : status === "valid"
                                ? " tile-filled"
                                : ""
                        }`}
                      >
                        <label
                          className="tile-label"
                          htmlFor={`tile-score-${activeStudent.id}-${subject.id}`}
                        >
                          <span className="tile-num">{idx + 1}</span>
                          <span className="tile-name">
                            {subject.name.trim() || `Mapel ${idx + 1}`}
                          </span>
                        </label>
                        <input
                          ref={(el) => {
                            subjectInputRefs.current[idx] = el;
                          }}
                          id={`tile-score-${activeStudent.id}-${subject.id}`}
                          type="number"
                          min="0"
                          max="100"
                          step="0.1"
                          inputMode="decimal"
                          enterKeyHint={idx < subjects.length - 1 ? "next" : "done"}
                          className="tile-input"
                          value={value}
                          onChange={(e) =>
                            updateScore(activeStudent.id, subject.id, e.target.value)
                          }
                          onKeyDown={(e) => handlePerSantriKeyDown(e, idx)}
                          placeholder="—"
                          aria-invalid={status === "invalid"}
                        />
                        {status === "invalid" ? (
                          <span className="tile-error">0–100</span>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                <div className="santri-bottom-actions">
                  <button
                    type="button"
                    className="button button-secondary"
                    onClick={() => goToStudentOffset(-1)}
                    disabled={activeStudentIndex === 0}
                  >
                    <ChevronLeft size={18} aria-hidden="true" />
                    Sebelumnya
                  </button>
                  {activeStudentIndex < students.length - 1 ? (
                    <button
                      type="button"
                      className="button button-primary button-next-santri"
                      onClick={() => goToStudentOffset(1)}
                    >
                      Lanjut Santri {activeStudentIndex + 2}
                      <ChevronRight size={18} aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="button button-primary button-next-santri"
                      onClick={() => setMainTab("rekap")}
                    >
                      Lihat Rekap Nilai
                      <CheckCircle2 size={18} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            ) : null}

            {inputMode === "per-mapel" && activeSubject ? (
              <div className="per-mapel-workspace">
                <div className="subject-chips-scroll" aria-label="Pilih mata pelajaran">
                  {subjects.map((subject, idx) => {
                    const isActive = subject.id === activeSubject.id;
                    const res = subjectResults[idx];
                    return (
                      <button
                        key={subject.id}
                        type="button"
                        className={`subject-chip${isActive ? " subject-chip-active" : ""}`}
                        onClick={() => setSelectedSubjectId(subject.id)}
                      >
                        <span>
                          {idx + 1}. {subject.name.trim() || `Mapel ${idx + 1}`}
                        </span>
                        <small>
                          {res?.filled ?? 0}/{students.length}
                        </small>
                      </button>
                    );
                  })}
                </div>

                <div className="mapel-summary-bar">
                  <div className="mapel-summary-title">
                    <button
                      type="button"
                      className="nav-arrow-btn-sm"
                      onClick={() => goToSubjectOffset(-1)}
                      disabled={activeSubjectIndex === 0}
                      aria-label="Mapel sebelumnya"
                    >
                      <ChevronLeft size={18} aria-hidden="true" />
                    </button>
                    <div>
                      <strong>
                        {activeSubjectIndex + 1}. {activeSubject.name}
                      </strong>
                      <span>
                        Rata-rata mapel:{" "}
                        <b>{formatAverage(activeSubjectResult?.average ?? null)}</b> (
                        {activeSubjectResult?.filled ?? 0}/{students.length} terisi)
                      </span>
                    </div>
                    <button
                      type="button"
                      className="nav-arrow-btn-sm"
                      onClick={() => goToSubjectOffset(1)}
                      disabled={activeSubjectIndex >= subjects.length - 1}
                      aria-label="Mapel berikutnya"
                    >
                      <ChevronRight size={18} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="per-mapel-list">
                  {students.map((student, idx) => {
                    const value = scores[scoreKey(student.id, activeSubject.id)] ?? "";
                    const status = getScoreStatus(value);
                    const numeric = getValidScore(value);
                    const isBelowKkm = numeric !== null && numeric < kkm;

                    return (
                      <div className="per-mapel-row" key={student.id}>
                        <div className="per-mapel-student">
                          <span className="row-no">{idx + 1}</span>
                          <span className="row-name">
                            {student.name.trim() || `Santri ${idx + 1}`}
                          </span>
                        </div>
                        <div className="per-mapel-input-wrap">
                          <input
                            ref={(el) => {
                              studentScoreInputRefs.current[idx] = el;
                            }}
                            type="number"
                            min="0"
                            max="100"
                            step="0.1"
                            inputMode="decimal"
                            enterKeyHint={idx < students.length - 1 ? "next" : "done"}
                            className={`per-mapel-input${
                              status === "invalid"
                                ? " input-invalid"
                                : isBelowKkm
                                  ? " input-warn"
                                  : ""
                            }`}
                            value={value}
                            onChange={(e) =>
                              updateScore(student.id, activeSubject.id, e.target.value)
                            }
                            onKeyDown={(e) => handlePerMapelKeyDown(e, idx)}
                            placeholder="—"
                            aria-label={`Nilai ${activeSubject.name} untuk ${student.name}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {inputMode === "tabel" ? (
              <div className="ledger-workspace">
                <div className="ledger-hint">
                  <Info size={16} aria-hidden="true" />
                  <span>
                    Geser tabel ke kanan untuk melihat ke-{subjects.length} mata pelajaran.
                    Kolom <strong>JMLH</strong> dan <strong>RATA-RATA</strong> dihitung
                    otomatis.
                  </span>
                </div>

                <div className="ledger-scroll-wrap">
                  <table className="ledger-table">
                    <thead>
                      <tr>
                        <th className="sticky-col-no" rowSpan={2}>
                          NO
                        </th>
                        <th className="sticky-col-name" rowSpan={2}>
                          NAMA SANTRI
                        </th>
                        <th colSpan={subjects.length} className="ledger-group-header">
                          MATA PELAJARAN
                        </th>
                        <th className="sticky-col-total" rowSpan={2}>
                          JMLH
                        </th>
                        <th className="sticky-col-avg" rowSpan={2}>
                          RATA-RATA
                        </th>
                      </tr>
                      <tr>
                        {subjects.map((subject, idx) => (
                          <th key={subject.id} className="ledger-subject-th">
                            <span className="ledger-sub-num">{idx + 1}</span>
                            <span>{subject.name.trim() || `M${idx + 1}`}</span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {studentResults.map((result) => (
                        <tr key={result.student.id}>
                          <td className="sticky-col-no num-cell">{result.index + 1}</td>
                          <td className="sticky-col-name">
                            <input
                              type="text"
                              className="ledger-name-input"
                              value={result.student.name}
                              onChange={(e) =>
                                updateStudentName(result.student.id, e.target.value)
                              }
                              aria-label={`Nama santri nomor ${result.index + 1}`}
                            />
                          </td>
                          {subjects.map((subject) => {
                            const val =
                              scores[scoreKey(result.student.id, subject.id)] ?? "";
                            const status = getScoreStatus(val);
                            const num = getValidScore(val);
                            const isWarn = num !== null && num < kkm;
                            return (
                              <td key={subject.id} className="ledger-score-td">
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  step="0.1"
                                  inputMode="decimal"
                                  className={`ledger-score-input${
                                    status === "invalid"
                                      ? " input-invalid"
                                      : isWarn
                                        ? " input-warn"
                                        : ""
                                  }`}
                                  value={val}
                                  onChange={(e) =>
                                    updateScore(
                                      result.student.id,
                                      subject.id,
                                      e.target.value,
                                    )
                                  }
                                  placeholder="·"
                                  aria-label={`${subject.name} ${result.student.name}`}
                                />
                              </td>
                            );
                          })}
                          <td className="sticky-col-total num-cell ledger-total-cell">
                            {result.filled > 0 ? formatTotal(result.total) : "—"}
                          </td>
                          <td className="sticky-col-avg num-cell ledger-avg-cell">
                            {formatAverage(result.average)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
          </section>
        ) : null}

        {mainTab === "rekap" ? (
          <section className="tab-panel" aria-label="Rekap dan ekspor nilai">
            <div className="rekap-stats-grid">
              <article className="stat-card">
                <span className="stat-label">Rata-rata Kelas</span>
                <strong className="stat-value">{formatAverage(classAverage)}</strong>
                <span className="stat-caption">{totalFilledScores} nilai terisi</span>
              </article>
              <article className="stat-card">
                <span className="stat-label">Nilai Tertinggi</span>
                <strong className="stat-value">
                  {topStudent ? formatAverage(topStudent.average) : "—"}
                </strong>
                <span className="stat-caption">
                  {topStudent ? topStudent.student.name : "Belum ada nilai"}
                </span>
              </article>
              <article className="stat-card">
                <span className="stat-label">Santri Lengkap</span>
                <strong className="stat-value">
                  {completeStudents}
                  <small>/{students.length}</small>
                </strong>
                <span className="stat-caption">Semua {subjects.length} mapel terisi</span>
              </article>
              <article className="stat-card">
                <span className="stat-label">Kelengkapan</span>
                <strong className="stat-value">{formatPercent(overallCompletion)}</strong>
                <span className="stat-caption">Dari {totalPossibleScores} kolom</span>
              </article>
            </div>

            <div className="export-bar">
              <button className="button button-secondary" type="button" onClick={copyTable}>
                <Clipboard size={16} aria-hidden="true" />
                Salin ke Excel
              </button>
              <button className="button button-secondary" type="button" onClick={downloadCsv}>
                <Download size={16} aria-hidden="true" />
                Unduh CSV
              </button>
              <button className="button button-primary" type="button" onClick={printResults}>
                <Printer size={16} aria-hidden="true" />
                Cetak / PDF
              </button>
            </div>

            <div className="rekap-controls">
              <div className="search-box">
                <Search size={17} aria-hidden="true" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama santri..."
                  aria-label="Cari nama santri"
                />
              </div>

              <div className="rekap-controls-right">
                <div className="sort-pills">
                  <button
                    type="button"
                    className={`sort-chip${sortKey === "index" ? " sort-chip-active" : ""}`}
                    onClick={() => toggleSort("index")}
                  >
                    No
                  </button>
                  <button
                    type="button"
                    className={`sort-chip${sortKey === "average" ? " sort-chip-active" : ""}`}
                    onClick={() => toggleSort("average")}
                  >
                    Rata-rata
                    <ArrowUpDown size={13} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={`sort-chip${sortKey === "name" ? " sort-chip-active" : ""}`}
                    onClick={() => toggleSort("name")}
                  >
                    Nama
                  </button>
                </div>

                <div className="view-toggle">
                  <button
                    type="button"
                    className={`view-toggle-btn${
                      rekapViewMode === "kartu" ? " view-toggle-active" : ""
                    }`}
                    onClick={() => setRekapViewMode("kartu")}
                  >
                    Kartu
                  </button>
                  <button
                    type="button"
                    className={`view-toggle-btn${
                      rekapViewMode === "tabel" ? " view-toggle-active" : ""
                    }`}
                    onClick={() => setRekapViewMode("tabel")}
                  >
                    Tabel Lengkap
                  </button>
                </div>
              </div>
            </div>

            {rekapViewMode === "kartu" ? (
              <div className="rekap-card-list">
                {filteredAndSortedResults.map((result) => {
                  const isExpanded = Boolean(expandedStudentIds[result.student.id]);
                  const tone = getScoreBadgeTone(result.average);

                  return (
                    <article className="rekap-student-card" key={result.student.id}>
                      <div className="rekap-card-top">
                        <div className="rekap-card-identity">
                          <span className="row-no">{result.index + 1}</span>
                          <div>
                            <strong>{result.student.name.trim() || "Tanpa nama"}</strong>
                            <small>
                              {result.filled}/{subjects.length} mapel terisi
                            </small>
                          </div>
                        </div>

                        <div className="rekap-card-scores">
                          <div className="rekap-mini-stat">
                            <small>JMLH</small>
                            <strong>
                              {result.filled > 0 ? formatTotal(result.total) : "—"}
                            </strong>
                          </div>
                          <div className={`rekap-avg-pill tone-${tone}`}>
                            <small>RATA-RATA</small>
                            <strong>{formatAverage(result.average)}</strong>
                          </div>
                        </div>
                      </div>

                      <div className="rekap-card-actions">
                        <button
                          type="button"
                          className="text-action-btn"
                          onClick={() => toggleExpandedStudent(result.student.id)}
                        >
                          {isExpanded ? (
                            <>
                              Tutup rincian 15 mapel
                              <ChevronUp size={15} aria-hidden="true" />
                            </>
                          ) : (
                            <>
                              Lihat rincian {subjects.length} mapel
                              <ChevronDown size={15} aria-hidden="true" />
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          className="text-action-btn"
                          onClick={() => {
                            setSelectedStudentId(result.student.id);
                            setInputMode("per-santri");
                            setMainTab("input");
                          }}
                        >
                          Edit nilai
                        </button>
                      </div>

                      {isExpanded ? (
                        <div className="rekap-subject-breakdown">
                          {subjects.map((subject, idx) => {
                            const rawVal =
                              scores[scoreKey(result.student.id, subject.id)] ?? "";
                            const num = getValidScore(rawVal);
                            const isWarn = num !== null && num < kkm;
                            return (
                              <div
                                key={subject.id}
                                className={`breakdown-chip${isWarn ? " breakdown-warn" : ""}`}
                              >
                                <span>
                                  {idx + 1}. {subject.name}
                                </span>
                                <strong>{rawVal.trim() !== "" ? rawVal : "—"}</strong>
                              </div>
                            );
                          })}
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="ledger-scroll-wrap">
                <table className="ledger-table rekap-full-table">
                  <thead>
                    <tr>
                      <th className="sticky-col-no" rowSpan={2}>
                        NO
                      </th>
                      <th className="sticky-col-name" rowSpan={2}>
                        NAMA SANTRI
                      </th>
                      <th colSpan={subjects.length} className="ledger-group-header">
                        MATA PELAJARAN
                      </th>
                      <th className="sticky-col-total" rowSpan={2}>
                        JMLH
                      </th>
                      <th className="sticky-col-avg" rowSpan={2}>
                        RATA-RATA
                      </th>
                    </tr>
                    <tr>
                      {subjects.map((subject, idx) => (
                        <th key={subject.id} className="ledger-subject-th">
                          <span className="ledger-sub-num">{idx + 1}</span>
                          <span>{subject.name.trim() || `M${idx + 1}`}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAndSortedResults.map((result) => (
                      <tr key={result.student.id}>
                        <td className="sticky-col-no num-cell">{result.index + 1}</td>
                        <td className="sticky-col-name rekap-name-cell">
                          {result.student.name.trim() || "Tanpa nama"}
                        </td>
                        {subjects.map((subject) => {
                          const val =
                            scores[scoreKey(result.student.id, subject.id)] ?? "";
                          const num = getValidScore(val);
                          const isWarn = num !== null && num < kkm;
                          return (
                            <td
                              key={subject.id}
                              className={`num-cell rekap-val-cell${
                                isWarn ? " rekap-val-warn" : ""
                              }`}
                            >
                              {val.trim() !== "" ? val : ""}
                            </td>
                          );
                        })}
                        <td className="sticky-col-total num-cell ledger-total-cell">
                          {result.filled > 0 ? formatTotal(result.total) : "—"}
                        </td>
                        <td className="sticky-col-avg num-cell ledger-avg-cell">
                          {formatAverage(result.average)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="rekap-footer-row">
                      <td className="sticky-col-no" />
                      <td className="sticky-col-name">RATA-RATA MAPEL</td>
                      {subjectResults.map((res) => (
                        <td key={res.subject.id} className="num-cell">
                          {formatAverage(res.average)}
                        </td>
                      ))}
                      <td className="sticky-col-total num-cell">
                        {formatTotal(totalScore)}
                      </td>
                      <td className="sticky-col-avg num-cell">
                        {formatAverage(classAverage)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </section>
        ) : null}

        {mainTab === "atur" ? (
          <section className="tab-panel settings-panel" aria-label="Pengaturan kelas">
            <div className="section-card">
              <div className="card-heading">
                <div>
                  <p className="section-kicker">Identitas Rekap</p>
                  <h2>Kelas &amp; KKM</h2>
                </div>
              </div>
              <div className="settings-two-col">
                <div className="field-group">
                  <label htmlFor="class-title-input">Judul Kelas / Semester</label>
                  <input
                    id="class-title-input"
                    type="text"
                    value={classTitle}
                    onChange={(e) => setClassTitle(e.target.value)}
                    placeholder="Contoh: Kelas II PAS Semester I 2026"
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="kkm-input">Penanda Nilai di Bawah KKM</label>
                  <input
                    id="kkm-input"
                    type="number"
                    min="0"
                    max="100"
                    value={kkm}
                    onChange={(e) => setKkm(Number(e.target.value) || 0)}
                  />
                </div>
              </div>
            </div>

            <div className="section-card">
              <div className="card-heading">
                <div>
                  <p className="section-kicker">Format 15 Kolom</p>
                  <h2>Daftar Mata Pelajaran ({subjects.length})</h2>
                  <p className="card-description">
                    Sudah disesuaikan dengan format kertas (IQRO sampai WUDU). Bisa diubah
                    kapan saja.
                  </p>
                </div>
                <div className="card-heading-actions">
                  <button
                    type="button"
                    className="button button-quiet"
                    onClick={resetToStandardSubjects}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    15 Mapel Standar
                  </button>
                  <button
                    type="button"
                    className="button button-outline"
                    onClick={addSubject}
                  >
                    <Plus size={16} aria-hidden="true" />
                    Tambah Mapel
                  </button>
                </div>
              </div>

              <div className="settings-subject-grid">
                {subjects.map((subject, idx) => (
                  <div className="settings-subject-item" key={subject.id}>
                    <span className="row-no">{idx + 1}</span>
                    <input
                      type="text"
                      value={subject.name}
                      onChange={(e) => updateSubjectName(subject.id, e.target.value)}
                      aria-label={`Nama mata pelajaran ${idx + 1}`}
                    />
                    <button
                      type="button"
                      className="icon-button icon-button-danger"
                      onClick={() => removeSubject(subject)}
                      aria-label={`Hapus ${subject.name}`}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="section-card">
              <div className="card-heading">
                <div>
                  <p className="section-kicker">Daftar Absen</p>
                  <h2>Daftar Santri ({students.length})</h2>
                  <p className="card-description">
                    Bisa tempel daftar nama langsung dari WhatsApp atau Excel agar tidak
                    mengetik satu per satu.
                  </p>
                </div>
                <div className="card-heading-actions">
                  <button
                    type="button"
                    className="button button-secondary"
                    onClick={() => setShowBulkPaste((v) => !v)}
                  >
                    <ListChecks size={16} aria-hidden="true" />
                    Tempel Banyak Nama
                  </button>
                  <button
                    type="button"
                    className="button button-outline"
                    onClick={addStudent}
                  >
                    <Plus size={16} aria-hidden="true" />
                    Tambah Santri
                  </button>
                </div>
              </div>

              {showBulkPaste ? (
                <div className="bulk-paste-box">
                  <label htmlFor="bulk-names-textarea">
                    Tempel daftar nama santri (satu nama per baris):
                  </label>
                  <textarea
                    id="bulk-names-textarea"
                    rows={6}
                    value={bulkNamesText}
                    onChange={(e) => setBulkNamesText(e.target.value)}
                    placeholder={"ABIZAR NUR H\nALLISA\nANINDIA K\n..."}
                  />
                  <div className="bulk-paste-actions">
                    <button
                      type="button"
                      className="button button-quiet"
                      onClick={() => setShowBulkPaste(false)}
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      className="button button-primary"
                      onClick={applyBulkStudentNames}
                    >
                      <Check size={16} aria-hidden="true" />
                      Terapkan Daftar Nama
                    </button>
                  </div>
                </div>
              ) : null}

              <div className="settings-student-list">
                {students.map((student, idx) => (
                  <div className="settings-student-item" key={student.id}>
                    <span className="row-no">{idx + 1}</span>
                    <input
                      type="text"
                      value={student.name}
                      onChange={(e) => updateStudentName(student.id, e.target.value)}
                      aria-label={`Nama santri ${idx + 1}`}
                    />
                    <button
                      type="button"
                      className="icon-button icon-button-danger"
                      onClick={() => removeStudent(student)}
                      aria-label={`Hapus ${student.name}`}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="section-card danger-zone-card">
              <div className="card-heading">
                <div>
                  <p className="section-kicker">Kelola Data</p>
                  <h2>Bersihkan atau Reset</h2>
                </div>
              </div>
              <div className="danger-actions">
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={clearScoresOnly}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  Kosongkan Nilai Saja (Nama Aman)
                </button>
                <button
                  type="button"
                  className="button button-danger-outline"
                  onClick={resetAllData}
                >
                  <Trash2 size={16} aria-hidden="true" />
                  Reset Semua Data
                </button>
              </div>
            </div>
          </section>
        ) : null}
      </div>

      {/* Print-only view matching exact paper format: NO | NAMA SANTRI | 15 Mapel | JMLH | RATA-RATA */}
      <section className="print-only-sheet" aria-hidden="true">
        <div className="print-header">
          <h1>REKAPITULASI NILAI {classTitle.toUpperCase()}</h1>
        </div>
        <table className="print-table">
          <thead>
            <tr>
              <th rowSpan={2}>NO</th>
              <th rowSpan={2}>NAMA SANTRI</th>
              <th colSpan={subjects.length}>MATA PELAJARAN</th>
              <th rowSpan={2}>JMLH</th>
              <th rowSpan={2}>RATA-RATA</th>
            </tr>
            <tr>
              {subjects.map((subject, idx) => (
                <th key={subject.id}>
                  <div>{idx + 1}</div>
                  <div>{subject.name}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {studentResults.map((result) => (
              <tr key={result.student.id}>
                <td className="center">{result.index + 1}</td>
                <td>{result.student.name}</td>
                {subjects.map((subject) => (
                  <td key={subject.id} className="center">
                    {scores[scoreKey(result.student.id, subject.id)] ?? ""}
                  </td>
                ))}
                <td className="center bold">
                  {result.filled > 0 ? formatTotal(result.total) : ""}
                </td>
                <td className="center bold">
                  {result.average !== null ? formatAverage(result.average) : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Mobile bottom tab bar */}
      <nav className="mobile-bottom-nav no-print" aria-label="Navigasi bawah">
        <button
          type="button"
          className={`bottom-nav-item${mainTab === "input" ? " bottom-nav-active" : ""}`}
          onClick={() => setMainTab("input")}
        >
          <Grid3X3 size={20} aria-hidden="true" />
          <span>Input Nilai</span>
        </button>
        <button
          type="button"
          className={`bottom-nav-item${mainTab === "rekap" ? " bottom-nav-active" : ""}`}
          onClick={() => setMainTab("rekap")}
        >
          <FileSpreadsheet size={20} aria-hidden="true" />
          <span>Rekap</span>
        </button>
        <button
          type="button"
          className={`bottom-nav-item${mainTab === "atur" ? " bottom-nav-active" : ""}`}
          onClick={() => setMainTab("atur")}
        >
          <Users size={20} aria-hidden="true" />
          <span>Atur Kelas</span>
        </button>
      </nav>

      {/* Student picker modal / bottom sheet */}
      {showStudentPicker ? (
        <div
          className="modal-backdrop no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Pilih santri"
          onClick={() => setShowStudentPicker(false)}
        >
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <strong>Pilih Santri ({students.length})</strong>
              <button
                type="button"
                className="icon-button"
                onClick={() => setShowStudentPicker(false)}
                aria-label="Tutup daftar santri"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="modal-search">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={studentPickerQuery}
                onChange={(e) => setStudentPickerQuery(e.target.value)}
                placeholder="Cari nomor atau nama santri..."
                autoFocus
              />
            </div>
            <div className="modal-list">
              {pickerStudents.map((res) => {
                const isSelected = res.student.id === activeStudent?.id;
                return (
                  <button
                    key={res.student.id}
                    type="button"
                    className={`modal-student-item${
                      isSelected ? " modal-student-selected" : ""
                    }`}
                    onClick={() => {
                      setSelectedStudentId(res.student.id);
                      setShowStudentPicker(false);
                      setStudentPickerQuery("");
                    }}
                  >
                    <span className="row-no">{res.index + 1}</span>
                    <span className="modal-student-name">
                      {res.student.name.trim() || `Santri ${res.index + 1}`}
                    </span>
                    <span className="modal-student-meta">
                      <small>
                        {res.filled}/{subjects.length}
                      </small>
                      <strong>{formatAverage(res.average)}</strong>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {notice ? (
        <div className="toast no-print" role="status" aria-live="polite">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>{notice}</span>
          <button
            className="toast-close"
            type="button"
            aria-label="Tutup pemberitahuan"
            onClick={() => setNotice(null)}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </main>
  );
}
