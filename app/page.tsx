import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  Check,
  ClipboardList,
  Download,
  FileSpreadsheet,
  Smartphone,
} from "lucide-react";

const previewStudents = ["Aisyah", "Bima", "Citra", "Daffa"];

export default function Home() {
  return (
    <main className="landing-page">
      <div className="landing-container">
        <header className="landing-header">
          <Link className="brand" href="/" aria-label="NilaiRapor beranda">
            <span className="brand-mark">
              <Calculator size={19} strokeWidth={2.2} aria-hidden="true" />
            </span>
            <span>NilaiRapor</span>
          </Link>
          <span className="header-note">
            <Smartphone size={15} aria-hidden="true" />
            Ready dipakai di HP
          </span>
        </header>

        <section className="landing-hero">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="eyebrow-dot" aria-hidden="true" />
              Untuk guru dan orang tua
            </div>
            <h1>
              Hitung nilai raport
              <span> tanpa buka Excel.</span>
            </h1>
            <p className="hero-description">
              Masukkan nilai per mata pelajaran, lalu lihat total dan rata-rata
              setiap siswa dalam hitungan detik. Tinggal buka di HP.
            </p>
            <div className="hero-actions">
              <Link className="button button-primary button-large" href="/kalkulator">
                Mulai Aja
                <ArrowRight size={19} aria-hidden="true" />
              </Link>
              <span className="action-caption">
                <Check size={16} aria-hidden="true" />
                Tidak perlu login
              </span>
            </div>
            <div className="hero-points" aria-label="Keunggulan aplikasi">
              <span>
                <Check size={15} aria-hidden="true" /> Nilai kosong tetap aman
              </span>
              <span>
                <Check size={15} aria-hidden="true" /> Data tersimpan otomatis
              </span>
            </div>
          </div>

          <div className="hero-visual" aria-label="Contoh tampilan hasil nilai">
            <div className="preview-card">
              <div className="preview-card-header">
                <div>
                  <span className="preview-kicker">Rekapitulasi nilai</span>
                  <strong>Kelas II PAS</strong>
                </div>
                <span className="preview-status">
                  <span className="status-dot" aria-hidden="true" />
                  Tersimpan
                </span>
              </div>
              <div className="preview-metrics">
                <div>
                  <span>Rata-rata</span>
                  <strong>85,7</strong>
                </div>
                <div>
                  <span>Siswa</span>
                  <strong>33</strong>
                </div>
                <div>
                  <span>Mata pelajaran</span>
                  <strong>15</strong>
                </div>
              </div>
              <div className="preview-table" role="table" aria-label="Contoh hasil nilai">
                <div className="preview-table-head" role="row">
                  <span role="columnheader">Santri</span>
                  <span role="columnheader">JMLH</span>
                  <span role="columnheader">Rata-rata</span>
                </div>
                {previewStudents.map((student, index) => (
                  <div className="preview-table-row" role="row" key={student}>
                    <span role="cell">
                      <span className={`avatar avatar-${index + 1}`}>{student[0]}</span>
                      {student}
                    </span>
                    <span role="cell" className="number-cell">
                      {index === 2 ? "1.275" : "1.280"}
                    </span>
                    <span role="cell" className="number-cell preview-average">
                      {index === 2 ? "85,0" : "85,3"}
                    </span>
                  </div>
                ))}
              </div>
              <div className="preview-footer">
                <span>
                  <ClipboardList size={15} aria-hidden="true" />
                  Hasil dihitung otomatis
                </span>
                <span className="preview-export">
                  <FileSpreadsheet size={15} aria-hidden="true" />
                  CSV
                </span>
              </div>
            </div>
            <div className="floating-note floating-note-top">
              <span className="floating-icon floating-icon-orange">
                <Download size={17} aria-hidden="true" />
              </span>
              <span>
                <strong>Siap diekspor</strong>
                <small>Salin ke Excel</small>
              </span>
            </div>
            <div className="floating-note floating-note-bottom">
              <span className="floating-icon floating-icon-teal">
                <Check size={17} aria-hidden="true" />
              </span>
              <span>
                <strong>Tidak wajib diisi</strong>
                <small>Nilai kosong diabaikan</small>
              </span>
            </div>
          </div>
        </section>

        <section className="landing-features" aria-label="Fitur aplikasi">
          <article className="feature-item">
            <span className="feature-icon feature-icon-teal">
              <Calculator size={20} aria-hidden="true" />
            </span>
            <div>
              <h2>Hitung otomatis</h2>
              <p>Total dan rata-rata langsung berubah saat nilai diisi.</p>
            </div>
          </article>
          <article className="feature-item">
            <span className="feature-icon feature-icon-orange">
              <Smartphone size={20} aria-hidden="true" />
            </span>
            <div>
              <h2>Nyaman di HP</h2>
              <p>Tampilan rapi untuk layar sempit maupun laptop.</p>
            </div>
          </article>
          <article className="feature-item">
            <span className="feature-icon feature-icon-blue">
              <FileSpreadsheet size={20} aria-hidden="true" />
            </span>
            <div>
              <h2>Hasil satu tombol</h2>
              <p>Salin, unduh CSV, atau cetak hasil dalam format tabel.</p>
            </div>
          </article>
        </section>

        <footer className="landing-footer">
          <span>NilaiRapor</span>
          <span>Buat pembagian raport jadi lebih tenang.</span>
        </footer>
      </div>
    </main>
  );
}
